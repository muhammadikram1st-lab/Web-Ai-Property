<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\District;
use App\Models\ValuationLog;
use App\Services\AIServiceClient;
use App\Services\SpatialCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ValuationController extends Controller
{
    protected SpatialCalculationService $spatialService;
    protected AIServiceClient $aiClient;
    protected PropertyListingController $listingController;

    public function __construct(
        SpatialCalculationService $spatialService,
        AIServiceClient $aiClient,
        PropertyListingController $listingController
    ) {
        $this->spatialService = $spatialService;
        $this->aiClient = $aiClient;
        $this->listingController = $listingController;
    }

    public function evaluate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            // Physical Building
            'luas_tanah' => 'required|numeric|min:15|max:5000',
            'luas_bangunan' => 'required|numeric|min:10|max:5000',
            'kamar_tidur' => 'required|integer|min:1|max:20',
            'kamar_mandi' => 'required|integer|min:1|max:15',
            'daya_listrik_va' => 'required|integer|min:450|max:66000',
            'garasi_mobil' => 'required|integer|in:0,1,2',
            'shm_status' => 'required|integer|in:0,1',
            'lebar_akses_jalan_mobil' => 'required|integer|in:0,1,2',
            'jumlah_lantai' => 'required|integer|min:1|max:5',
            'harga_penawaran' => 'nullable|integer|min:1000000',

            // Coordinates & District
            'latitude' => 'required|numeric|between:-6.4,-6.0',
            'longitude' => 'required|numeric|between:106.6,107.0',
            'district_name' => 'nullable|string',
            'address_text' => 'nullable|string',
        ]);

        $lat = (float)$validated['latitude'];
        $lon = (float)$validated['longitude'];

        // 1. Calculate Spatial Distances to Amenities (MRT, KRL, Toll, etc.)
        $distances = $this->spatialService->calculateDistances($lat, $lon);

        // 2. Resolve or match District
        $districtName = $validated['district_name'] ?? 'Tebet';
        $district = District::where('name', 'like', "%{$districtName}%")->first();
        if (!$district) {
            $district = District::where('name', 'Tebet')->first();
        }

        // 3. Prepare AI Request Payload
        $spesifikasi = [
            'luas_tanah' => (float)$validated['luas_tanah'],
            'luas_bangunan' => (float)$validated['luas_bangunan'],
            'kamar_tidur' => (int)$validated['kamar_tidur'],
            'kamar_mandi' => (int)$validated['kamar_mandi'],
            'daya_listrik_va' => (int)$validated['daya_listrik_va'],
            'garasi_mobil' => (int)$validated['garasi_mobil'],
            'shm_status' => (int)$validated['shm_status'],
            'lebar_akses_jalan_mobil' => (int)$validated['lebar_akses_jalan_mobil'],
            'jumlah_lantai' => (int)$validated['jumlah_lantai'],
        ];

        $lokasi = [
            'kota' => $district ? $district->city : null,
            'kecamatan' => $district ? $district->name : ($districtName ?: 'Tebet'),
            'latitude' => $lat,
            'longitude' => $lon,
        ];

        $offeredPrice = isset($validated['harga_penawaran']) ? (int)$validated['harga_penawaran'] : null;

        // 4. Call Machine Learning Engine
        $aiResponse = $this->aiClient->evaluate($spesifikasi, $lokasi, $offeredPrice);

        $valuasi = $aiResponse['data']['hasil_valuasi'] ?? [];
        $risiko = $aiResponse['data']['analisis_risiko'] ?? [];
        $explainable = $aiResponse['data']['explainable_ai'] ?? [];
        $indikatorFisik = $aiResponse['data']['indikator_fisik_turunan'] ?? [
            'rasio_bangunan_tanah' => round($spesifikasi['luas_bangunan'] / max($spesifikasi['luas_tanah'], 1), 2),
            'total_ruangan' => $spesifikasi['kamar_tidur'] + $spesifikasi['kamar_mandi'],
        ];
        $referensiSpasial = $aiResponse['data']['referensi_spasial'] ?? [];
        $osrm12 = $aiResponse['data']['geospasial_osrm_12'] ?? ($distances['osrm_12'] ?? []);
        $radius36 = $aiResponse['data']['kepadatan_radius_36'] ?? ($distances['densities_36'] ?? []);
        $fasilitasTerdekat = $aiResponse['data']['fasilitas_terdekat'] ?? [];
        $osrmAktif = $aiResponse['data']['osrm_aktif'] ?? false;

        // 5. Store Valuation Log in Database (using real OSRM distances from AI Service)
        $logId = (string)Str::uuid();
        $authenticatedUserId = auth('sanctum')->id();
        $valuationLog = ValuationLog::create([
            'id' => $logId,
            'user_id' => $authenticatedUserId,
            'district_id' => $district?->id,
            'address_text' => $validated['address_text'] ?? ($district ? "{$district->name}, {$district->city}" : "DKI Jakarta"),
            'user_latitude' => $lat,
            'user_longitude' => $lon,

            'land_area' => $spesifikasi['luas_tanah'],
            'building_area' => $spesifikasi['luas_bangunan'],
            'bedrooms' => $spesifikasi['kamar_tidur'],
            'bathrooms' => $spesifikasi['kamar_mandi'],
            'electricity_va' => $spesifikasi['daya_listrik_va'],
            'garage_code' => $spesifikasi['garasi_mobil'],
            'shm_code' => $spesifikasi['shm_status'],
            'road_width_code' => $spesifikasi['lebar_akses_jalan_mobil'],
            'floors' => $spesifikasi['jumlah_lantai'],

            'dist_mrt_km' => $osrm12['mrt'] ?? $distances['dist_mrt_km'],
            'dist_krl_km' => $osrm12['krl'] ?? $distances['dist_krl_km'],
            'dist_transjakarta_km' => $osrm12['transjakarta'] ?? $distances['dist_transjakarta_km'],
            'dist_toll_km' => $osrm12['tol'] ?? $distances['dist_toll_km'],
            'dist_water_km' => $osrm12['air'] ?? $distances['dist_water_km'],
            'dist_airport_km' => $osrm12['bandara'] ?? $distances['dist_airport_km'],
            'dist_school_km' => $osrm12['sekolah'] ?? $distances['dist_school_km'],
            'dist_hospital_km' => $osrm12['rs'] ?? $distances['dist_hospital_km'],
            'dist_mall_km' => $osrm12['mall'] ?? $distances['dist_mall_km'],

            'offered_price' => $offeredPrice,
            'predicted_fair_price' => $valuasi['estimasi_harga_wajar'] ?? 1500000000,
            'price_lower_bound' => $valuasi['batas_bawah_wajar'] ?? 1350000000,
            'price_upper_bound' => $valuasi['batas_atas_wajar'] ?? 1650000000,
            'risk_status' => $risiko['status_kewajaran'] ?? 'Fair',
            'deviation_pct' => $risiko['persentase_selisih'] ?? 0.0,
            'top_factors_json' => $explainable['top_factors'] ?? [],

            'ip_address' => $request->ip(),
            'user_agent' => $request->header('User-Agent'),
        ]);

        $comparableListings = $this->listingController->findComparableListings(
            $lat,
            $lon,
            $spesifikasi['luas_tanah'],
            $spesifikasi['luas_bangunan'],
            6
        );

        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $valuationLog->id,
                'district' => [
                    'name' => $district?->name ?? 'Tebet',
                    'city' => $district?->city ?? 'Jakarta Selatan',
                ],
                'coordinates' => [
                    'latitude' => $lat,
                    'longitude' => $lon,
                ],
                'distances' => $distances,
                'geospasial_osrm_12' => $osrm12,
                'kepadatan_radius_36' => $radius36,
                'fasilitas_terdekat' => $fasilitasTerdekat,
                'osrm_aktif' => $osrmAktif,
                'indikator_fisik_turunan' => $indikatorFisik,
                'referensi_spasial' => $referensiSpasial,
                'hasil_valuasi' => $valuasi,
                'analisis_risiko' => $risiko,
                'explainable_ai' => $explainable,
                'comparable_listings' => $comparableListings,
                'created_at' => $valuationLog->created_at->toIso8601String(),
            ],
        ]);
    }

    public function history(): JsonResponse
    {
        $logs = ValuationLog::with('district')
            ->orderBy('created_at', 'desc')
            ->limit(20)
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $logs,
        ]);
    }

    public function show(string $id): JsonResponse
    {
        $log = ValuationLog::with('district')->find($id);
        if (!$log) {
            return response()->json(['status' => 'error', 'message' => 'Record not found'], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $log,
        ]);
    }
}
