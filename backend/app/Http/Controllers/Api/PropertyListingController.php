<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PropertyListing;
use App\Services\SpatialCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PropertyListingController extends Controller
{
    protected SpatialCalculationService $spatialService;

    public function __construct(SpatialCalculationService $spatialService)
    {
        $this->spatialService = $spatialService;
    }

    private function computeMedian(array $values): float
    {
        if (empty($values)) {
            return 0.0;
        }
        sort($values);
        $count = count($values);
        $mid = intdiv($count, 2);
        if ($count % 2 === 0) {
            return ($values[$mid - 1] + $values[$mid]) / 2.0;
        }
        return (float)$values[$mid];
    }

    private function enrichListingWithGeospatial(PropertyListing $item, float $districtMedianPpm2 = 0): array
    {
        $arr = $item->toArray();
        $lt = max((float)$item->land_area, 1.0);
        $lb = (float)$item->building_area;
        $ppm2 = (int)round($item->price / $lt);

        $geo = $this->spatialService->calculateFullGeospatialProfile((float)$item->latitude, (float)$item->longitude);
        $osrm = $geo['osrm_12'];
        $dens = $geo['densities_36'];

        $total1km = 0;
        $total3km = 0;
        foreach ($dens as $d) {
            $total1km += $d['r1km'] ?? 0;
            $total3km += $d['r3km'] ?? 0;
        }

        $arr['price_per_m2'] = $ppm2;
        $arr['building_land_ratio'] = round($lb / $lt, 2);
        $arr['total_rooms'] = (int)$item->bedrooms + (int)$item->bathrooms;
        $arr['vs_district_median_pct'] = $districtMedianPpm2 > 0
            ? round((($ppm2 - $districtMedianPpm2) / $districtMedianPpm2) * 100, 1)
            : 0.0;
        $arr['geospatial'] = [
            'osrm_12' => $osrm,
            'poi_count_1km' => $total1km,
            'poi_count_3km' => $total3km,
            'schools_1km' => $dens['sekolah']['r1km'] ?? 0,
            'hospitals_3km' => $dens['rs']['r3km'] ?? 0,
            'transit_3km' => ($dens['mrt']['r3km'] ?? 0) + ($dens['lrt']['r3km'] ?? 0) + ($dens['krl']['r3km'] ?? 0) + ($dens['transjakarta']['r3km'] ?? 0),
        ];

        return $arr;
    }

    public function index(Request $request): JsonResponse
    {
        $query = PropertyListing::publicActive();

        if ($request->filled('city')) {
            $query->where('city_name', 'like', '%' . $request->input('city') . '%');
        }

        if ($request->filled('district')) {
            $query->where('district_name', 'like', '%' . $request->input('district') . '%');
        }

        $limit = min(100, max(6, (int)$request->input('limit', 12)));
        $listings = $query->orderBy('id', 'desc')->limit($limit)->get();

        $ppm2List = [];
        foreach ($listings as $l) {
            $ppm2List[] = $l->price / max($l->land_area, 1.0);
        }
        $medPpm2 = $this->computeMedian($ppm2List);

        $enriched = [];
        foreach ($listings as $l) {
            $enriched[] = $this->enrichListingWithGeospatial($l, $medPpm2);
        }

        $totalCount = PropertyListing::publicActive()->count();

        return response()->json([
            'status' => 'success',
            'meta' => [
                'total_listings' => $totalCount,
                'median_price_per_m2' => (int)round($medPpm2),
            ],
            'data' => $enriched,
        ]);
    }

    /**
     * Endpoint Data Pasar & Indikator Geospasial Wilayah (Sesuai Tabel 3.2 & 18 Variabel Penelitian)
     */
    public function marketAnalytics(Request $request): JsonResponse
    {
        $city = $request->input('city', '');
        $district = $request->input('district', '');

        $allListings = PropertyListing::publicActive()->get();

        // Build district directory with counts & median price/m2
        $byDistrict = [];
        foreach ($allListings as $l) {
            if ($city && stripos($l->city_name, $city) === false) {
                continue;
            }
            $ppm2 = $l->price / max($l->land_area, 15.0);
            if ($ppm2 < 4_000_000 || $ppm2 > 130_000_000) {
                continue;
            }
            $dKey = $l->district_name;
            $byDistrict[$dKey]['city_name'] = $l->city_name;
            $byDistrict[$dKey]['ppm2'][] = $ppm2;
            $byDistrict[$dKey]['count'] = ($byDistrict[$dKey]['count'] ?? 0) + 1;
        }

        $districtOptions = [];
        foreach ($byDistrict as $dName => $info) {
            $districtOptions[] = [
                'district_name' => $dName,
                'city_name' => $info['city_name'],
                'listing_count' => $info['count'],
                'median_price_per_m2' => (int)round($this->computeMedian($info['ppm2'])),
            ];
        }
        usort($districtOptions, fn($a, $b) => $b['listing_count'] <=> $a['listing_count']);

        // Filter target subset (public approved only, newest first so newly approved listings appear at top!)
        $filteredQuery = PropertyListing::publicActive()->orderBy('id', 'desc');
        if ($city) {
            $filteredQuery->where('city_name', 'like', '%' . $city . '%');
        }
        if ($district) {
            $filteredQuery->where('district_name', 'like', '%' . $district . '%');
        }
        $subset = $filteredQuery->get();
        if ($subset->isEmpty()) {
            $subset = $allListings;
        }

        $prices = [];
        $ppm2Values = [];
        $lats = [];
        $lons = [];
        $ltSum = 0;
        $lbSum = 0;
        $roomsSum = 0;
        $floorsSum = 0;
        $elecSum = 0;
        $shmCount = 0;
        $wideRoadCount = 0;

        foreach ($subset as $item) {
            $ppm2 = $item->price / max($item->land_area, 15.0);
            if ($ppm2 >= 4_500_000 && $ppm2 <= 125_000_000) {
                $ppm2Values[] = $ppm2;
                $prices[] = (float)$item->price;
            }
            $lats[] = (float)$item->latitude;
            $lons[] = (float)$item->longitude;
            $ltSum += (float)$item->land_area;
            $lbSum += (float)$item->building_area;
            $roomsSum += ((int)$item->bedrooms + (int)$item->bathrooms);
            $floorsSum += (int)$item->floors;
            $elecSum += (int)$item->electricity_va;
            if ((int)$item->shm_code === 1) {
                $shmCount++;
            }
            if ((int)$item->road_width_code === 2) {
                $wideRoadCount++;
            }
        }

        $n = max($subset->count(), 1);
        $centerLat = array_sum($lats) / count($lats);
        $centerLon = array_sum($lons) / count($lons);

        $medianPpm2 = (int)round($this->computeMedian($ppm2Values));
        $meanPpm2 = !empty($ppm2Values) ? (int)round(array_sum($ppm2Values) / count($ppm2Values)) : 0;
        $medianHousePrice = (int)round($this->computeMedian($prices));

        // Variabel 18: Spatial KNN-10 around the selected area's centroid
        $neighborDists = [];
        foreach ($allListings as $cand) {
            $candPpm2 = $cand->price / max($cand->land_area, 15.0);
            if ($candPpm2 < 4_500_000 || $candPpm2 > 125_000_000) {
                continue;
            }
            $dKm = $this->spatialService->haversine($centerLat, $centerLon, (float)$cand->latitude, (float)$cand->longitude);
            $neighborDists[] = ['dist' => $dKm, 'ppm2' => $candPpm2];
        }
        usort($neighborDists, fn($a, $b) => $a['dist'] <=> $b['dist']);
        $top10 = array_slice($neighborDists, 0, 10);
        $top10Ppm2 = array_column($top10, 'ppm2');
        $knn10MeanPpm2 = !empty($top10Ppm2) ? (int)round(array_sum($top10Ppm2) / count($top10Ppm2)) : $meanPpm2;
        $knn10MedianPpm2 = !empty($top10Ppm2) ? (int)round($this->computeMedian($top10Ppm2)) : $medianPpm2;

        // Variabel 15 & 16: Regional 12-Category OSRM Distances & 36 Radius Densities
        $regionalGeo = $this->spatialService->calculateFullGeospatialProfile($centerLat, $centerLon);
        $poiCatalog = $this->spatialService->getPoiCatalogMetadata();

        // Top listings in selected area enriched with full geospatial & physical criteria
        $limit = min(24, max(6, (int)$request->input('limit', 9)));
        $displayItems = [];
        foreach ($subset->take($limit) as $item) {
            $displayItems[] = $this->enrichListingWithGeospatial($item, $medianPpm2);
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'scope' => [
                    'city' => $city ?: 'Seluruh DKI Jakarta',
                    'district' => $district ?: 'Semua Kecamatan',
                    'sample_count' => $subset->count(),
                    'total_jakarta_listings' => $allListings->count(),
                    'centroid' => [
                        'latitude' => round($centerLat, 5),
                        'longitude' => round($centerLon, 5),
                    ],
                ],
                'price_benchmarks' => [
                    'median_price_per_m2' => $medianPpm2,
                    'mean_price_per_m2' => $meanPpm2,
                    'median_house_price' => $medianHousePrice,
                    'knn10_mean_price_per_m2' => $knn10MeanPpm2,
                    'knn10_median_price_per_m2' => $knn10MedianPpm2,
                ],
                'criteria_averages' => [
                    'avg_land_area' => round($ltSum / $n, 1),
                    'avg_building_area' => round($lbSum / $n, 1),
                    'avg_building_land_ratio' => round(($lbSum / max($ltSum, 1.0)), 2),
                    'avg_total_rooms' => round($roomsSum / $n, 1),
                    'avg_floors' => round($floorsSum / $n, 1),
                    'avg_electricity_va' => (int)round($elecSum / $n),
                    'shm_percentage' => round(($shmCount / $n) * 100, 0),
                    'wide_road_percentage' => round(($wideRoadCount / $n) * 100, 0),
                ],
                'regional_geospatial' => [
                    'osrm_12' => $regionalGeo['osrm_12'],
                    'densities_36' => $regionalGeo['densities_36'],
                ],
                'poi_catalog_table_3_2' => [
                    'total_clean_points' => 11267,
                    'categories' => $poiCatalog,
                ],
                'district_rankings' => array_slice($districtOptions, 0, 18),
                'listings' => $displayItems,
            ],
        ]);
    }

    public function comparables(Request $request): JsonResponse
    {
        $lat = (float)$request->input('latitude', -6.2297);
        $lon = (float)$request->input('longitude', 106.8582);
        $landArea = (float)$request->input('luas_tanah', 120);
        $buildingArea = (float)$request->input('luas_bangunan', 90);
        $limit = min(12, max(3, (int)$request->input('limit', 6)));

        $comparables = $this->findComparableListings($lat, $lon, $landArea, $buildingArea, $limit);

        return response()->json([
            'status' => 'success',
            'data' => $comparables,
        ]);
    }

    public function findComparableListings(
        float $lat,
        float $lon,
        float $landArea = 120,
        float $buildingArea = 90,
        int $limit = 6
    ): array {
        $candidates = PropertyListing::publicActive()
            ->whereBetween('latitude', [$lat - 0.12, $lat + 0.12])
            ->whereBetween('longitude', [$lon - 0.12, $lon + 0.12])
            ->get();

        if ($candidates->count() < $limit) {
            $candidates = PropertyListing::publicActive()->limit(150)->get();
        }

        $ppm2List = [];
        foreach ($candidates as $c) {
            $p = $c->price / max($c->land_area, 15.0);
            if ($p >= 4_500_000 && $p <= 125_000_000) {
                $ppm2List[] = $p;
            }
        }
        $localMedian = $this->computeMedian($ppm2List);

        $scored = [];
        foreach ($candidates as $item) {
            $distKm = $this->spatialService->haversine($lat, $lon, (float)$item->latitude, (float)$item->longitude);
            $landDiffRatio = abs($item->land_area - $landArea) / max($landArea, 30.0);
            $bldgDiffRatio = abs($item->building_area - $buildingArea) / max($buildingArea, 30.0);

            $score = ($distKm * 0.65) + (($landDiffRatio + $bldgDiffRatio) * 1.8);

            $arr = $this->enrichListingWithGeospatial($item, $localMedian);
            $arr['distance_km'] = round($distKm, 2);
            $arr['similarity_score'] = round(max(55, 100 - min(45, $score * 8)), 0);
            $arr['_sort_score'] = $score;
            $scored[] = $arr;
        }

        usort($scored, fn($a, $b) => $a['_sort_score'] <=> $b['_sort_score']);
        $top = array_slice($scored, 0, $limit);

        foreach ($top as &$entry) {
            unset($entry['_sort_score']);
        }

        return $top;
    }
}
