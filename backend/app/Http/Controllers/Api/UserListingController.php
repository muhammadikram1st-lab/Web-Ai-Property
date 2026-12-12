<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\District;
use App\Models\PropertyListing;
use App\Services\AIServiceClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class UserListingController extends Controller
{
    protected AIServiceClient $aiClient;

    public function __construct(AIServiceClient $aiClient)
    {
        $this->aiClient = $aiClient;
    }

    private function formatPriceDisplay(int $price): string
    {
        if ($price >= 1_000_000_000) {
            $m = rtrim(rtrim(number_format($price / 1_000_000_000, 2, ',', '.'), '0'), ',');
            return "Rp {$m} Miliar";
        }
        $jt = number_format(round($price / 1_000_000), 0, ',', '.');
        return "Rp {$jt} Juta";
    }

    private function normalizeWhatsapp(?string $raw): ?string
    {
        if (! $raw) {
            return null;
        }
        $digits = preg_replace('/\D+/', '', $raw);
        if (! $digits) {
            return null;
        }
        if (str_starts_with($digits, '0')) {
            return '62' . substr($digits, 1);
        }
        if (str_starts_with($digits, '8')) {
            return '62' . $digits;
        }
        return $digits;
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $items = PropertyListing::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(function (PropertyListing $item) {
                $arr = $item->toArray();
                $lt = max((float) $item->land_area, 1.0);
                $arr['price_per_m2'] = (int) round($item->price / $lt);
                return $arr;
            });

        $summary = [
            'total' => $items->count(),
            'pending' => $items->where('verification_status', 'pending')->count(),
            'approved' => $items->where('verification_status', 'approved')->count(),
            'rejected' => $items->where('verification_status', 'rejected')->count(),
            'sold' => $items->where('verification_status', 'sold')->count(),
        ];

        return response()->json([
            'status' => 'success',
            'data' => [
                'summary' => $summary,
                'listings' => $items->values(),
            ],
        ]);
    }

    public function priceCheck(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'luas_tanah' => 'required|numeric|min:15|max:5000',
            'luas_bangunan' => 'required|numeric|min:10|max:5000',
            'kamar_tidur' => 'required|integer|min:1|max:20',
            'kamar_mandi' => 'required|integer|min:1|max:15',
            'daya_listrik_va' => 'required|integer|min:450|max:66000',
            'garasi_mobil' => 'required|integer|in:0,1,2',
            'shm_status' => 'required|integer|in:0,1',
            'lebar_akses_jalan_mobil' => 'required|integer|in:0,1,2',
            'jumlah_lantai' => 'required|integer|min:1|max:5',
            'harga_penawaran' => 'required|integer|min:50000000',
            'latitude' => 'required|numeric|between:-6.4,-6.0',
            'longitude' => 'required|numeric|between:106.6,107.0',
            'district_name' => 'nullable|string',
        ]);

        $districtName = $validated['district_name'] ?? 'Tebet';
        $district = District::where('name', 'like', "%{$districtName}%")->first()
            ?? District::where('name', 'Tebet')->first();

        $spesifikasi = [
            'luas_tanah' => (float) $validated['luas_tanah'],
            'luas_bangunan' => (float) $validated['luas_bangunan'],
            'kamar_tidur' => (int) $validated['kamar_tidur'],
            'kamar_mandi' => (int) $validated['kamar_mandi'],
            'daya_listrik_va' => (int) $validated['daya_listrik_va'],
            'garasi_mobil' => (int) $validated['garasi_mobil'],
            'shm_status' => (int) $validated['shm_status'],
            'lebar_akses_jalan_mobil' => (int) $validated['lebar_akses_jalan_mobil'],
            'jumlah_lantai' => (int) $validated['jumlah_lantai'],
        ];

        $lokasi = [
            'kota' => $district?->city,
            'kecamatan' => $district?->name ?? ($districtName ?: 'Tebet'),
            'latitude' => (float) $validated['latitude'],
            'longitude' => (float) $validated['longitude'],
        ];

        $aiResponse = $this->aiClient->evaluate($spesifikasi, $lokasi, (int) $validated['harga_penawaran']);

        return response()->json([
            'status' => 'success',
            'data' => [
                'hasil_valuasi' => $aiResponse['data']['hasil_valuasi'] ?? [],
                'analisis_risiko' => $aiResponse['data']['analisis_risiko'] ?? [],
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['required', 'string', 'min:8', 'max:200'],
            'price' => ['required', 'integer', 'min:50000000', 'max:500000000000'],
            'district_name' => ['required', 'string', 'max:100'],
            'latitude' => ['required', 'numeric', 'between:-6.40,-6.08'],
            'longitude' => ['required', 'numeric', 'between:106.67,107.02'],
            'land_area' => ['required', 'numeric', 'min:15', 'max:5000'],
            'building_area' => ['required', 'numeric', 'min:10', 'max:5000'],
            'bedrooms' => ['required', 'integer', 'min:1', 'max:20'],
            'bathrooms' => ['required', 'integer', 'min:1', 'max:15'],
            'electricity_va' => ['required', 'integer', 'min:450', 'max:66000'],
            'garage_code' => ['required', 'integer', 'in:0,1,2'],
            'shm_code' => ['required', 'integer', 'in:0,1'],
            'road_width_code' => ['required', 'integer', 'in:0,1,2'],
            'floors' => ['required', 'integer', 'min:1', 'max:5'],
            'certificate_label' => ['nullable', 'string', 'max:40'],
            'description' => ['required', 'string', 'min:15', 'max:2500'],
            'contact_whatsapp' => ['required', 'string', 'min:9', 'max:30'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'image_url' => ['nullable', 'url', 'max:500'],
        ], [
            'latitude.between' => 'Titik lokasi rumah harus berada di wilayah Provinsi DKI Jakarta.',
            'longitude.between' => 'Titik lokasi rumah harus berada di wilayah Provinsi DKI Jakarta.',
            'image.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $district = District::where('name', 'like', '%' . trim($validated['district_name']) . '%')->first();
        $resolvedDistrictName = $district?->name ?? trim($validated['district_name']);
        $resolvedCityName = $district?->city ?? 'DKI Jakarta';

        $imageUrl = $validated['image_url'] ?? null;
        if ($request->hasFile('image')) {
            $storedPath = $request->file('image')->store('listings', 'public');
            $imageUrl = '/storage/' . ltrim($storedPath, '/');
        }

        $normalizedWa = $this->normalizeWhatsapp($validated['contact_whatsapp']);
        if (! $user->phone_whatsapp && $normalizedWa) {
            $user->update(['phone_whatsapp' => $normalizedWa]);
        }

        $certLabel = ! empty($validated['certificate_label'])
            ? trim($validated['certificate_label'])
            : ((int) $validated['shm_code'] === 1 ? 'SHM' : 'HGB / Lainnya');

        $listing = PropertyListing::create([
            'user_id' => $user->id,
            'external_id' => 'USR-' . strtoupper(Str::random(10)),
            'source' => 'UserListing',
            'verification_status' => 'pending',
            'title' => trim($validated['title']),
            'price' => (int) $validated['price'],
            'price_display' => $this->formatPriceDisplay((int) $validated['price']),
            'district_id' => $district?->id,
            'district_name' => $resolvedDistrictName,
            'city_name' => $resolvedCityName,
            'latitude' => (float) $validated['latitude'],
            'longitude' => (float) $validated['longitude'],
            'land_area' => (float) $validated['land_area'],
            'building_area' => (float) $validated['building_area'],
            'bedrooms' => (int) $validated['bedrooms'],
            'bathrooms' => (int) $validated['bathrooms'],
            'electricity_va' => (int) $validated['electricity_va'],
            'garage_code' => (int) $validated['garage_code'],
            'shm_code' => (int) $validated['shm_code'],
            'road_width_code' => (int) $validated['road_width_code'],
            'floors' => (int) $validated['floors'],
            'certificate_label' => $certLabel,
            'description' => trim($validated['description']),
            'contact_whatsapp' => $normalizedWa,
            'image_url' => $imageUrl,
            'source_url' => null,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Pendaftaran rumah berhasil dikirim dan sedang menunggu verifikasi Administrator.',
            'data' => $listing,
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $listing = PropertyListing::where('id', $id)->where('user_id', $user->id)->first();

        if (! $listing) {
            return response()->json([
                'status' => 'error',
                'message' => 'Iklan rumah tidak ditemukan.',
            ], 404);
        }

        if (in_array($listing->verification_status, ['sold', 'withdrawn'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Iklan yang sudah terjual atau ditarik tidak dapat diubah lagi.',
            ], 422);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'min:8', 'max:200'],
            'price' => ['sometimes', 'required', 'integer', 'min:50000000', 'max:500000000000'],
            'district_name' => ['sometimes', 'required', 'string', 'max:100'],
            'latitude' => ['sometimes', 'required', 'numeric', 'between:-6.40,-6.08'],
            'longitude' => ['sometimes', 'required', 'numeric', 'between:106.67,107.02'],
            'land_area' => ['sometimes', 'required', 'numeric', 'min:15', 'max:5000'],
            'building_area' => ['sometimes', 'required', 'numeric', 'min:10', 'max:5000'],
            'bedrooms' => ['sometimes', 'required', 'integer', 'min:1', 'max:20'],
            'bathrooms' => ['sometimes', 'required', 'integer', 'min:1', 'max:15'],
            'electricity_va' => ['sometimes', 'required', 'integer', 'min:450', 'max:66000'],
            'garage_code' => ['sometimes', 'required', 'integer', 'in:0,1,2'],
            'shm_code' => ['sometimes', 'required', 'integer', 'in:0,1'],
            'road_width_code' => ['sometimes', 'required', 'integer', 'in:0,1,2'],
            'floors' => ['sometimes', 'required', 'integer', 'min:1', 'max:5'],
            'description' => ['sometimes', 'required', 'string', 'min:15', 'max:2500'],
            'contact_whatsapp' => ['sometimes', 'required', 'string', 'min:9', 'max:30'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if (isset($validated['price'])) {
            $validated['price_display'] = $this->formatPriceDisplay((int) $validated['price']);
        }
        if (isset($validated['contact_whatsapp'])) {
            $validated['contact_whatsapp'] = $this->normalizeWhatsapp($validated['contact_whatsapp']);
        }
        if (isset($validated['district_name'])) {
            $district = District::where('name', 'like', '%' . trim($validated['district_name']) . '%')->first();
            $validated['district_id'] = $district?->id;
            $validated['district_name'] = $district?->name ?? trim($validated['district_name']);
            $validated['city_name'] = $district?->city ?? $listing->city_name;
        }
        if ($request->hasFile('image')) {
            if ($listing->image_url && str_starts_with($listing->image_url, '/storage/')) {
                Storage::disk('public')->delete(substr($listing->image_url, strlen('/storage/')));
            }
            $storedPath = $request->file('image')->store('listings', 'public');
            $validated['image_url'] = '/storage/' . ltrim($storedPath, '/');
        }
        unset($validated['image']);

        // Resubmit rejected listing back to pending review
        if ($listing->verification_status === 'rejected') {
            $validated['verification_status'] = 'pending';
            $validated['admin_note'] = null;
        }

        $listing->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Data iklan rumah berhasil diperbarui.',
            'data' => $listing->fresh(),
        ]);
    }

    public function markSold(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $listing = PropertyListing::where('id', $id)->where('user_id', $user->id)->first();

        if (! $listing) {
            return response()->json([
                'status' => 'error',
                'message' => 'Iklan rumah tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'sold_price' => ['nullable', 'integer', 'min:50000000', 'max:500000000000'],
        ]);

        $listing->update([
            'verification_status' => 'sold',
            'sold_price' => $validated['sold_price'] ?? $listing->price,
            'sold_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Iklan telah ditandai Terjual dan otomatis dihapus dari tampilan publik.',
            'data' => $listing->fresh(),
        ]);
    }

    public function withdraw(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $listing = PropertyListing::where('id', $id)->where('user_id', $user->id)->first();

        if (! $listing) {
            return response()->json([
                'status' => 'error',
                'message' => 'Iklan rumah tidak ditemukan.',
            ], 404);
        }

        $listing->update([
            'verification_status' => 'withdrawn',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Iklan telah ditarik dan tidak lagi ditampilkan di katalog publik.',
            'data' => $listing->fresh(),
        ]);
    }
}
