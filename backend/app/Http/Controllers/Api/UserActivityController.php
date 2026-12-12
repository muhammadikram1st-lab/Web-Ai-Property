<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PropertyListing;
use App\Models\SavedListing;
use App\Models\ValuationLog;
use App\Services\SpatialCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserActivityController extends Controller
{
    protected SpatialCalculationService $spatialService;

    public function __construct(SpatialCalculationService $spatialService)
    {
        $this->spatialService = $spatialService;
    }

    public function valuations(Request $request): JsonResponse
    {
        $user = $request->user();

        $logs = ValuationLog::with('district')
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(50)
            ->get()
            ->map(function (ValuationLog $log) {
                return [
                    'id' => $log->id,
                    'district_name' => $log->district?->name ?? 'Tebet',
                    'city_name' => $log->district?->city ?? 'DKI Jakarta',
                    'address_text' => $log->address_text,
                    'latitude' => $log->user_latitude,
                    'longitude' => $log->user_longitude,
                    'land_area' => $log->land_area,
                    'building_area' => $log->building_area,
                    'bedrooms' => $log->bedrooms,
                    'bathrooms' => $log->bathrooms,
                    'electricity_va' => $log->electricity_va,
                    'garage_code' => $log->garage_code,
                    'shm_code' => $log->shm_code,
                    'road_width_code' => $log->road_width_code,
                    'floors' => $log->floors,
                    'offered_price' => $log->offered_price,
                    'predicted_fair_price' => $log->predicted_fair_price,
                    'price_lower_bound' => $log->price_lower_bound,
                    'price_upper_bound' => $log->price_upper_bound,
                    'risk_status' => $log->risk_status,
                    'deviation_pct' => $log->deviation_pct,
                    'top_factors' => $log->top_factors_json ?? [],
                    'created_at' => $log->created_at?->toIso8601String(),
                ];
            });

        return response()->json([
            'status' => 'success',
            'data' => $logs,
        ]);
    }

    public function deleteValuation(Request $request, string $id): JsonResponse
    {
        $user = $request->user();

        $log = ValuationLog::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (! $log) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data riwayat valuasi tidak ditemukan.',
            ], 404);
        }

        $log->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Riwayat valuasi berhasil dihapus.',
        ]);
    }

    public function savedListings(Request $request): JsonResponse
    {
        $user = $request->user();

        $savedRecords = SavedListing::with('propertyListing')
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get();

        $savedIds = [];
        $listings = [];

        foreach ($savedRecords as $rec) {
            $listing = $rec->propertyListing;
            if (! $listing || $listing->verification_status !== 'approved') {
                continue;
            }
            $savedIds[] = (int) $listing->id;

            $arr = $listing->toArray();
            $lt = max((float) $listing->land_area, 1.0);
            $arr['price_per_m2'] = (int) round($listing->price / $lt);
            $geo = $this->spatialService->calculateFullGeospatialProfile(
                (float) $listing->latitude,
                (float) $listing->longitude
            );
            $arr['geospatial'] = [
                'osrm_12' => $geo['osrm_12'] ?? [],
            ];
            $arr['saved_at'] = $rec->created_at?->toIso8601String();
            $listings[] = $arr;
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'saved_ids' => $savedIds,
                'listings' => $listings,
            ],
        ]);
    }

    public function toggleSavedListing(Request $request, int $listingId): JsonResponse
    {
        $user = $request->user();

        $listing = PropertyListing::where('id', $listingId)
            ->where('verification_status', 'approved')
            ->first();

        if (! $listing) {
            return response()->json([
                'status' => 'error',
                'message' => 'Properti tidak ditemukan atau sudah tidak aktif.',
            ], 404);
        }

        $existing = SavedListing::where('user_id', $user->id)
            ->where('property_listing_id', $listing->id)
            ->first();

        if ($existing) {
            $existing->delete();
            $isSaved = false;
        } else {
            SavedListing::create([
                'user_id' => $user->id,
                'property_listing_id' => $listing->id,
            ]);
            $isSaved = true;
        }

        $savedIds = SavedListing::where('user_id', $user->id)
            ->pluck('property_listing_id')
            ->map(fn ($id) => (int) $id)
            ->values();

        return response()->json([
            'status' => 'success',
            'data' => [
                'saved' => $isSaved,
                'listing_id' => (int) $listing->id,
                'saved_ids' => $savedIds,
            ],
        ]);
    }
}
