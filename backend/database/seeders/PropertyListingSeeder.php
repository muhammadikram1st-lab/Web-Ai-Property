<?php

namespace Database\Seeders;

use App\Models\District;
use App\Models\PropertyListing;
use Illuminate\Database\Seeder;

class PropertyListingSeeder extends Seeder
{
    public function run(): void
    {
        $jsonPath = base_path('../ai-service/data/jakarta_scraped_properties.json');
        if (!file_exists($jsonPath)) {
            $this->command?->warn("Scraped JSON not found at: {$jsonPath}");
            return;
        }

        $decoded = json_decode(file_get_contents($jsonPath), true);
        $listings = $decoded['listings'] ?? [];

        if (empty($listings)) {
            $this->command?->warn('No listings found in scraped JSON.');
            return;
        }

        $districts = District::all();
        $now = now();
        $batch = [];

        foreach ($listings as $item) {
            $dName = $item['district_name'] ?? 'Tebet';
            $matchedDistrict = $districts->first(function ($d) use ($dName) {
                return stripos($d->name, $dName) !== false || stripos($dName, $d->name) !== false;
            });

            $batch[] = [
                'external_id' => $item['external_id'],
                'source' => $item['source'] ?? 'Rumah123',
                'title' => mb_substr($item['title'] ?? 'Rumah Residensial Jakarta', 0, 250),
                'price' => (int)($item['price'] ?? 1500000000),
                'price_display' => $item['price_display'] ?? null,
                'district_id' => $matchedDistrict?->id,
                'district_name' => $matchedDistrict?->name ?? $dName,
                'city_name' => $matchedDistrict?->city ?? ($item['city_name'] ?? 'Jakarta Selatan'),
                'latitude' => (float)($item['latitude'] ?? -6.2297),
                'longitude' => (float)($item['longitude'] ?? 106.8582),
                'land_area' => (float)($item['luas_tanah'] ?? 100),
                'building_area' => (float)($item['luas_bangunan'] ?? 80),
                'bedrooms' => (int)($item['kamar_tidur'] ?? 3),
                'bathrooms' => (int)($item['kamar_mandi'] ?? 2),
                'electricity_va' => (int)($item['daya_listrik_va'] ?? 2200),
                'garage_code' => (int)($item['garasi_mobil'] ?? 1),
                'shm_code' => (int)($item['shm_status'] ?? 1),
                'road_width_code' => (int)($item['lebar_akses_jalan_mobil'] ?? 2),
                'floors' => (int)($item['jumlah_lantai'] ?? 1),
                'certificate_label' => $item['certificate_label'] ?? 'SHM',
                'image_url' => $item['image_url'] ?? null,
                'source_url' => $item['source_url'] ?? null,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($batch, 150) as $chunk) {
            PropertyListing::upsert(
                $chunk,
                ['external_id'],
                [
                    'title',
                    'price',
                    'price_display',
                    'district_id',
                    'district_name',
                    'city_name',
                    'latitude',
                    'longitude',
                    'land_area',
                    'building_area',
                    'bedrooms',
                    'bathrooms',
                    'electricity_va',
                    'garage_code',
                    'shm_code',
                    'road_width_code',
                    'floors',
                    'certificate_label',
                    'image_url',
                    'source_url',
                    'updated_at',
                ]
            );
        }

        $this->command?->info('Seeded ' . count($batch) . ' scraped DKI Jakarta property listings.');
    }
}
