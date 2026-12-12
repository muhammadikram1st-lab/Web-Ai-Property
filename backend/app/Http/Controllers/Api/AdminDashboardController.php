<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PropertyListing;
use App\Models\User;
use App\Models\ValuationLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    public function overview(): JsonResponse
    {
        $totalValuations = ValuationLog::count();
        $valuationsLast7Days = ValuationLog::where('created_at', '>=', now()->subDays(7))->count();
        $totalUsers = User::count();
        $totalMembers = User::where('role', 'user')->count();

        $pendingListings = PropertyListing::where('verification_status', 'pending')->count();
        $approvedUserListings = PropertyListing::where('source', 'UserListing')
            ->where('verification_status', 'approved')
            ->count();
        $totalActiveListings = PropertyListing::where('verification_status', 'approved')->count();
        $soldListings = PropertyListing::where('verification_status', 'sold')->count();

        $riskRaw = ValuationLog::select('risk_status', DB::raw('COUNT(*) as total'))
            ->whereNotNull('risk_status')
            ->groupBy('risk_status')
            ->pluck('total', 'risk_status')
            ->toArray();

        $fairCount = (int) ($riskRaw['Fair'] ?? 0);
        $overpricedCount = (int) ($riskRaw['Overpriced'] ?? 0);
        $undervaluedCount = (int) ($riskRaw['Undervalued'] ?? 0);
        $riskTotal = max(1, $fairCount + $overpricedCount + $undervaluedCount);

        $topDistricts = ValuationLog::join('districts', 'valuation_logs.district_id', '=', 'districts.id')
            ->select(
                'districts.name as district_name',
                'districts.city as city_name',
                DB::raw('COUNT(*) as valuation_count'),
                DB::raw('ROUND(AVG(valuation_logs.predicted_fair_price)) as avg_predicted_price')
            )
            ->groupBy('districts.id', 'districts.name', 'districts.city')
            ->orderByDesc('valuation_count')
            ->limit(8)
            ->get();

        $recentValuations = ValuationLog::with(['district', 'user:id,name,email'])
            ->orderByDesc('created_at')
            ->limit(10)
            ->get()
            ->map(function (ValuationLog $log) {
                return [
                    'id' => $log->id,
                    'district_name' => $log->district?->name ?? 'Tebet',
                    'city_name' => $log->district?->city ?? 'DKI Jakarta',
                    'user_label' => $log->user ? $log->user->name : 'Pengunjung (Guest)',
                    'land_area' => $log->land_area,
                    'building_area' => $log->building_area,
                    'predicted_fair_price' => $log->predicted_fair_price,
                    'offered_price' => $log->offered_price,
                    'risk_status' => $log->risk_status,
                    'deviation_pct' => $log->deviation_pct,
                    'created_at' => $log->created_at?->toIso8601String(),
                ];
            });

        return response()->json([
            'status' => 'success',
            'data' => [
                'kpis' => [
                    'total_valuations' => $totalValuations,
                    'valuations_last_7_days' => $valuationsLast7Days,
                    'total_users' => $totalUsers,
                    'total_members' => $totalMembers,
                    'pending_listings' => $pendingListings,
                    'approved_user_listings' => $approvedUserListings,
                    'total_active_listings' => $totalActiveListings,
                    'sold_listings' => $soldListings,
                ],
                'risk_distribution' => [
                    'fair' => $fairCount,
                    'fair_pct' => round(($fairCount / $riskTotal) * 100, 1),
                    'overpriced' => $overpricedCount,
                    'overpriced_pct' => round(($overpricedCount / $riskTotal) * 100, 1),
                    'undervalued' => $undervaluedCount,
                    'undervalued_pct' => round(($undervaluedCount / $riskTotal) * 100, 1),
                ],
                'top_districts' => $topDistricts,
                'recent_valuations' => $recentValuations,
            ],
        ]);
    }

    public function listings(Request $request): JsonResponse
    {
        $status = $request->input('status', 'pending');
        $source = $request->input('source', 'user');

        $query = PropertyListing::with('owner:id,name,email')
            ->orderByDesc('created_at');

        if ($source === 'user') {
            $query->where('source', 'UserListing');
        }

        if ($status !== 'all') {
            $query->where('verification_status', $status);
        }

        $items = $query->limit(100)->get();

        // Precompute median price/m2 per district from approved baseline listings for fast anomaly check
        $approvedAll = PropertyListing::where('verification_status', 'approved')
            ->get(['district_name', 'price', 'land_area']);

        $districtBuckets = [];
        $globalPpm2 = [];
        foreach ($approvedAll as $row) {
            $ppm2 = $row->price / max((float) $row->land_area, 1.0);
            $globalPpm2[] = $ppm2;
            $key = strtolower(trim((string) $row->district_name));
            $districtBuckets[$key][] = $ppm2;
        }

        $medianOf = function (array $vals): float {
            if (empty($vals)) {
                return 22_000_000.0;
            }
            sort($vals);
            $n = count($vals);
            $mid = intdiv($n, 2);
            return $n % 2 === 0 ? ($vals[$mid - 1] + $vals[$mid]) / 2.0 : (float) $vals[$mid];
        };

        $globalMedian = $medianOf($globalPpm2);

        $enriched = $items->map(function (PropertyListing $item) use ($districtBuckets, $globalMedian, $medianOf) {
            $lt = max((float) $item->land_area, 1.0);
            $lb = (float) $item->building_area;
            $ppm2 = (int) round($item->price / $lt);

            $dKey = strtolower(trim((string) $item->district_name));
            $refMedian = ! empty($districtBuckets[$dKey]) ? $medianOf($districtBuckets[$dKey]) : $globalMedian;
            $ratio = $refMedian > 0 ? ($ppm2 / $refMedian) : 1.0;
            $diffPct = round(($ratio - 1.0) * 100, 1);

            $warnings = [];
            if ($item->latitude < -6.40 || $item->latitude > -6.08 || $item->longitude < 106.67 || $item->longitude > 107.02) {
                $warnings[] = 'Koordinat berada di luar batas Provinsi DKI Jakarta.';
            }
            if ($ratio > 2.4) {
                $warnings[] = 'Harga per m² sangat tinggi (' . ($diffPct > 0 ? "+{$diffPct}%" : "{$diffPct}%") . ' dari median kecamatan).';
            } elseif ($ratio < 0.3) {
                $warnings[] = 'Harga per m² sangat rendah (' . "{$diffPct}%" . ' dari median kecamatan).';
            }
            if ($lb / $lt > 4.5) {
                $warnings[] = 'Rasio luas bangunan terhadap luas tanah terindikasi tidak wajar.';
            }

            $severity = 'normal';
            if (count($warnings) > 0) {
                $severity = ($ratio > 3.5 || $ratio < 0.2 || $item->latitude < -6.40 || $item->latitude > -6.08)
                    ? 'high'
                    : 'warning';
            }

            $arr = $item->toArray();
            $arr['price_per_m2'] = $ppm2;
            $arr['owner_name'] = $item->owner?->name ?? 'Data Pasar';
            $arr['owner_email'] = $item->owner?->email ?? null;
            $arr['anomaly_check'] = [
                'severity' => $severity,
                'district_median_ppm2' => (int) round($refMedian),
                'vs_district_pct' => $diffPct,
                'warnings' => $warnings,
            ];
            return $arr;
        });

        $counts = [
            'pending' => PropertyListing::where('source', 'UserListing')->where('verification_status', 'pending')->count(),
            'approved' => PropertyListing::where('source', 'UserListing')->where('verification_status', 'approved')->count(),
            'rejected' => PropertyListing::where('source', 'UserListing')->where('verification_status', 'rejected')->count(),
            'sold' => PropertyListing::where('source', 'UserListing')->where('verification_status', 'sold')->count(),
            'withdrawn' => PropertyListing::where('source', 'UserListing')->where('verification_status', 'withdrawn')->count(),
            'all' => PropertyListing::where('source', 'UserListing')->count(),
        ];

        return response()->json([
            'status' => 'success',
            'data' => [
                'counts' => $counts,
                'listings' => $enriched->values(),
            ],
        ]);
    }

    public function verifyListing(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'action' => ['required', 'string', 'in:approve,reject,mark_sold,withdraw'],
            'admin_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $listing = PropertyListing::find($id);
        if (! $listing) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data iklan rumah tidak ditemukan.',
            ], 404);
        }

        $action = $validated['action'];
        $adminNote = isset($validated['admin_note']) ? trim($validated['admin_note']) : null;

        if ($action === 'reject' && empty($adminNote)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Mohon cantumkan alasan penolakan atau catatan revisi untuk pemilik rumah.',
            ], 422);
        }

        $adminId = $request->user()->id;

        if ($action === 'approve') {
            $listing->update([
                'verification_status' => 'approved',
                'admin_note' => null,
                'verified_by' => $adminId,
                'verified_at' => now(),
            ]);
            $msg = 'Iklan rumah telah disetujui dan resmi tayang pada katalog Data Pasar.';
        } elseif ($action === 'reject') {
            $listing->update([
                'verification_status' => 'rejected',
                'admin_note' => $adminNote,
                'verified_by' => $adminId,
                'verified_at' => now(),
            ]);
            $msg = 'Iklan rumah dikembalikan ke pemilik dengan catatan revisi.';
        } elseif ($action === 'mark_sold') {
            $listing->update([
                'verification_status' => 'sold',
                'sold_price' => $listing->sold_price ?? $listing->price,
                'sold_at' => now(),
            ]);
            $msg = 'Iklan ditandai Terjual dan disembunyikan dari tampilan publik.';
        } else {
            $listing->update([
                'verification_status' => 'withdrawn',
                'admin_note' => $adminNote ?: $listing->admin_note,
            ]);
            $msg = 'Iklan telah ditarik dari katalog publik.';
        }

        return response()->json([
            'status' => 'success',
            'message' => $msg,
            'data' => $listing->fresh(),
        ]);
    }
}
