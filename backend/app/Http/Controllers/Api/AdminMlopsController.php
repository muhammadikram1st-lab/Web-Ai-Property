<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ModelTrainingRun;
use App\Models\PropertyListing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Http;

class AdminMlopsController extends Controller
{
    private function aiBaseUrl(): string
    {
        return rtrim((string) config('services.ai_service.url', env('AI_SERVICE_URL', 'http://127.0.0.1:8001')), '/');
    }

    private function verifiedMemberListings()
    {
        return PropertyListing::where('source', 'UserListing')
            ->whereIn('verification_status', ['approved', 'sold'])
            ->orderByDesc('created_at')
            ->get();
    }

    public function status(): JsonResponse
    {
        $verifiedMemberCount = $this->verifiedMemberListings()->count();
        $untrainedMemberCount = PropertyListing::where('source', 'UserListing')
            ->whereIn('verification_status', ['approved', 'sold'])
            ->where('included_in_training', false)
            ->count();
        $totalVerifiedDb = PropertyListing::whereIn('verification_status', ['approved', 'sold'])->count();

        $aiStatus = null;
        $aiOnline = false;
        try {
            $resp = Http::timeout(8)->get($this->aiBaseUrl() . '/api/v1/model/status');
            if ($resp->ok()) {
                $aiStatus = $resp->json('data');
                $aiOnline = true;
            }
        } catch (\Throwable $e) {
            $aiOnline = false;
        }

        $runs = ModelTrainingRun::with('admin:id,name')
            ->orderByDesc('created_at')
            ->limit(20)
            ->get()
            ->map(function (ModelTrainingRun $r) {
                return [
                    'id' => $r->id,
                    'version_tag' => $r->version_tag,
                    'triggered_by_name' => $r->admin?->name ?? 'Administrator',
                    'base_sample_count' => $r->base_sample_count,
                    'added_verified_count' => $r->added_verified_count,
                    'old_r2' => $r->old_r2,
                    'new_r2' => $r->new_r2,
                    'old_mape' => $r->old_mape,
                    'new_mape' => $r->new_mape,
                    'status' => $r->status,
                    'notes' => $r->notes,
                    'created_at' => $r->created_at?->toIso8601String(),
                ];
            });

        return response()->json([
            'status' => 'success',
            'data' => [
                'ai_online' => $aiOnline,
                'active_model' => $aiStatus['active_model'] ?? null,
                'snapshots' => $aiStatus['snapshots'] ?? [],
                'pool' => [
                    'verified_member_listings' => $verifiedMemberCount,
                    'untrained_member_listings' => $untrainedMemberCount,
                    'total_verified_db_listings' => $totalVerifiedDb,
                ],
                'training_runs' => $runs,
            ],
        ]);
    }

    public function evaluateNewData(Request $request): JsonResponse
    {
        $scope = $request->input('scope', 'member');

        if ($scope === 'benchmark') {
            $items = PropertyListing::whereIn('verification_status', ['approved', 'sold'])
                ->inRandomOrder()
                ->limit(30)
                ->get();
        } else {
            $items = $this->verifiedMemberListings();
            if ($items->isEmpty()) {
                $items = PropertyListing::whereIn('verification_status', ['approved', 'sold'])
                    ->inRandomOrder()
                    ->limit(25)
                    ->get();
                $scope = 'benchmark_fallback';
            }
        }

        try {
            $resp = Http::timeout(60)->post($this->aiBaseUrl() . '/api/v1/model/evaluate-new-data', [
                'listings' => $items->toArray(),
            ]);

            if (! $resp->ok()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'AI Service gagal menjalankan evaluasi: ' . ($resp->json('detail') ?? $resp->status()),
                ], 502);
            }

            return response()->json([
                'status' => 'success',
                'data' => array_merge($resp->json('data') ?? [], [
                    'evaluation_scope' => $scope,
                ]),
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak dapat terhubung ke AI Service (port 8001). Pastikan FastAPI sedang berjalan.',
            ], 502);
        }
    }

    public function retrain(Request $request): JsonResponse
    {
        $notes = trim((string) $request->input('notes', ''));
        $verified = $this->verifiedMemberListings();

        try {
            $resp = Http::timeout(120)->post($this->aiBaseUrl() . '/api/v1/model/retrain', [
                'listings' => $verified->toArray(),
                'notes' => $notes ?: 'Candidate retraining dari Panel PMS Admin',
            ]);

            if (! $resp->ok()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Proses retraining gagal: ' . ($resp->json('detail') ?? $resp->status()),
                ], 502);
            }

            $resData = $resp->json('data') ?? [];
            $run = ModelTrainingRun::create([
                'version_tag' => $resData['version_tag'] ?? ('v1_' . now()->format('Ymd_His')),
                'triggered_by' => $request->user()->id,
                'base_sample_count' => (int) ($resData['base_sample_count'] ?? 6089),
                'added_verified_count' => (int) ($resData['added_verified_count'] ?? 0),
                'old_r2' => $resData['old_r2'] ?? null,
                'new_r2' => $resData['new_r2'] ?? null,
                'old_mape' => $resData['old_mape'] ?? null,
                'new_mape' => $resData['new_mape'] ?? null,
                'artifact_path' => $resData['artifact_path'] ?? null,
                'snapshot_path' => $resData['snapshot_path'] ?? null,
                'status' => 'candidate',
                'notes' => $notes ?: "Kandidat model baru dengan {$verified->count()} data iklan terverifikasi.",
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Kandidat model baru & snapshot backup selesai dibuat. Bandingkan metrik sebelum mengaktifkan.',
                'data' => [
                    'run' => $run,
                    'metrics' => $resData,
                ],
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menjalankan retraining ke AI Service: ' . $e->getMessage(),
            ], 502);
        }
    }

    public function promote(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'version_tag' => ['required', 'string', 'max:80'],
        ]);

        $tag = $validated['version_tag'];

        try {
            $resp = Http::timeout(30)->post($this->aiBaseUrl() . '/api/v1/model/promote', [
                'version_tag' => $tag,
            ]);

            if (! $resp->ok()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal mengaktifkan versi model: ' . ($resp->json('detail') ?? $resp->status()),
                ], 502);
            }

            ModelTrainingRun::where('status', 'active')->update(['status' => 'archived']);
            ModelTrainingRun::where('version_tag', $tag)->update(['status' => 'active']);

            if ($tag !== 'v1.0_original') {
                PropertyListing::where('source', 'UserListing')
                    ->whereIn('verification_status', ['approved', 'sold'])
                    ->update(['included_in_training' => true]);
            }

            $msg = $tag === 'v1.0_original'
                ? 'Model dan referensi dataset berhasil di-restore ke v1.0 Original.'
                : "Versi model {$tag} berhasil diaktifkan untuk seluruh layanan valuasi.";

            return response()->json([
                'status' => 'success',
                'message' => $msg,
                'data' => $resp->json('data'),
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghubungi AI Service saat aktivasi model.',
            ], 502);
        }
    }

    public function deleteVersion(string $versionTag): JsonResponse
    {
        $tag = trim($versionTag);
        if ($tag === '' || $tag === 'v1.0_original') {
            return response()->json([
                'status' => 'error',
                'message' => 'Versi baseline v1.0_original tidak dapat dihapus.',
            ], 422);
        }

        try {
            $resp = Http::timeout(20)->delete($this->aiBaseUrl() . '/api/v1/model/versions/' . urlencode($tag));
            if (! $resp->ok()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $resp->json('detail') ?? 'Gagal menghapus artefak model dari AI Service.',
                ], $resp->status() === 400 ? 422 : 502);
            }

            ModelTrainingRun::where('version_tag', $tag)->delete();

            return response()->json([
                'status' => 'success',
                'message' => "Versi model {$tag} berhasil dihapus dari riwayat dan penyimpanan.",
                'data' => $resp->json('data'),
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghubungi AI Service saat menghapus versi model.',
            ], 502);
        }
    }

    public function createManualSnapshot(Request $request): JsonResponse
    {
        $notes = trim((string) $request->input('notes', 'Backup snapshot manual oleh Administrator'));
        $tag = 'backup_' . now()->format('Ymd_His');
        $verified = $this->verifiedMemberListings();

        try {
            $resp = Http::timeout(90)->post($this->aiBaseUrl() . '/api/v1/model/retrain', [
                'listings' => $verified->toArray(),
                'version_tag' => $tag,
                'notes' => $notes,
            ]);

            if (! $resp->ok()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal membuat snapshot backup.',
                ], 502);
            }

            return response()->json([
                'status' => 'success',
                'message' => "Snapshot backup {$tag} berhasil disimpan ke Dataset Vault.",
                'data' => $resp->json('data'),
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak dapat terhubung ke AI Service untuk membuat snapshot.',
            ], 502);
        }
    }

    public function exportDataset(Request $request): Response|JsonResponse
    {
        $type = $request->input('type', 'verified_db');

        if ($type === 'verified_db') {
            $rows = PropertyListing::whereIn('verification_status', ['approved', 'sold'])
                ->orderByDesc('created_at')
                ->get();

            $handle = fopen('php://temp', 'r+');
            fputcsv($handle, [
                'id', 'source', 'verification_status', 'title', 'district_name', 'city_name',
                'latitude', 'longitude', 'land_area', 'building_area', 'bedrooms', 'bathrooms',
                'floors', 'electricity_va', 'garage_code', 'shm_code', 'road_width_code',
                'price', 'sold_price', 'created_at',
            ]);

            foreach ($rows as $r) {
                fputcsv($handle, [
                    $r->id, $r->source, $r->verification_status, $r->title, $r->district_name,
                    $r->city_name, $r->latitude, $r->longitude, $r->land_area, $r->building_area,
                    $r->bedrooms, $r->bathrooms, $r->floors, $r->electricity_va, $r->garage_code,
                    $r->shm_code, $r->road_width_code, $r->price, $r->sold_price,
                    $r->created_at?->toIso8601String(),
                ]);
            }

            rewind($handle);
            $csvContent = stream_get_contents($handle);
            fclose($handle);

            return response($csvContent, 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="valuasiproperti_verified_listings_' . now()->format('Ymd') . '.csv"',
            ]);
        }

        try {
            $resp = Http::timeout(60)->get($this->aiBaseUrl() . '/api/v1/datasets/download', [
                'type' => $type,
            ]);

            if (! $resp->ok()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal mengunduh file dataset dari AI Service.',
                ], 502);
            }

            $filenameMap = [
                'baseline' => 'dataset_baseline_v1_0_original.csv',
                'merged' => 'dataset_active_merged_spatial.csv',
                'poi' => 'data_poi_jakarta_11267.csv',
                'full_zip' => 'valuasiproperti_full_backup_' . now()->format('Ymd') . '.zip',
            ];
            $filename = $filenameMap[$type] ?? 'dataset_export.csv';
            $contentType = $type === 'full_zip' ? 'application/zip' : 'text/csv; charset=UTF-8';

            return response($resp->body(), 200, [
                'Content-Type' => $contentType,
                'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak dapat terhubung ke AI Service untuk export dataset.',
            ], 502);
        }
    }
}
