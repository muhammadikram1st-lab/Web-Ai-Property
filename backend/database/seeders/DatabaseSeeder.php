<?php

namespace Database\Seeders;

use App\Models\Amenity;
use App\Models\District;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $districts = [
            ['name' => 'Tebet', 'city' => 'Jakarta Selatan'],
            ['name' => 'Kebayoran Baru', 'city' => 'Jakarta Selatan'],
            ['name' => 'Kebayoran Lama', 'city' => 'Jakarta Selatan'],
            ['name' => 'Cilandak', 'city' => 'Jakarta Selatan'],
            ['name' => 'Mampang Prapatan', 'city' => 'Jakarta Selatan'],
            ['name' => 'Pasar Minggu', 'city' => 'Jakarta Selatan'],
            ['name' => 'Setiabudi', 'city' => 'Jakarta Selatan'],
            ['name' => 'Pancoran', 'city' => 'Jakarta Selatan'],
            ['name' => 'Jagakarsa', 'city' => 'Jakarta Selatan'],
            ['name' => 'Pesanggrahan', 'city' => 'Jakarta Selatan'],
            ['name' => 'Menteng', 'city' => 'Jakarta Pusat'],
            ['name' => 'Tanah Abang', 'city' => 'Jakarta Pusat'],
            ['name' => 'Gambir', 'city' => 'Jakarta Pusat'],
            ['name' => 'Senen', 'city' => 'Jakarta Pusat'],
            ['name' => 'Cempaka Putih', 'city' => 'Jakarta Pusat'],
            ['name' => 'Kemayoran', 'city' => 'Jakarta Pusat'],
            ['name' => 'Sawah Besar', 'city' => 'Jakarta Pusat'],
            ['name' => 'Johar Baru', 'city' => 'Jakarta Pusat'],
            ['name' => 'Kebon Jeruk', 'city' => 'Jakarta Barat'],
            ['name' => 'Kembangan', 'city' => 'Jakarta Barat'],
            ['name' => 'Palmerah', 'city' => 'Jakarta Barat'],
            ['name' => 'Grogol Petamburan', 'city' => 'Jakarta Barat'],
            ['name' => 'Tambora', 'city' => 'Jakarta Barat'],
            ['name' => 'Taman Sari', 'city' => 'Jakarta Barat'],
            ['name' => 'Cengkareng', 'city' => 'Jakarta Barat'],
            ['name' => 'Kalideres', 'city' => 'Jakarta Barat'],
            ['name' => 'Matraman', 'city' => 'Jakarta Timur'],
            ['name' => 'Jatinegara', 'city' => 'Jakarta Timur'],
            ['name' => 'Duren Sawit', 'city' => 'Jakarta Timur'],
            ['name' => 'Kramat Jati', 'city' => 'Jakarta Timur'],
            ['name' => 'Makasar', 'city' => 'Jakarta Timur'],
            ['name' => 'Pasar Rebo', 'city' => 'Jakarta Timur'],
            ['name' => 'Ciracas', 'city' => 'Jakarta Timur'],
            ['name' => 'Cipayung', 'city' => 'Jakarta Timur'],
            ['name' => 'Cakung', 'city' => 'Jakarta Timur'],
            ['name' => 'Pulo Gadung', 'city' => 'Jakarta Timur'],
            ['name' => 'Tanjung Priok', 'city' => 'Jakarta Utara'],
            ['name' => 'Kelapa Gading', 'city' => 'Jakarta Utara'],
            ['name' => 'Koja', 'city' => 'Jakarta Utara'],
            ['name' => 'Pademangan', 'city' => 'Jakarta Utara'],
            ['name' => 'Penjaringan', 'city' => 'Jakarta Utara'],
            ['name' => 'Cilincing', 'city' => 'Jakarta Utara'],
        ];

        foreach ($districts as $d) {
            District::firstOrCreate(['name' => $d['name'], 'city' => $d['city']]);
        }

        $tebet = District::where('name', 'Tebet')->first();
        $kebayoranBaru = District::where('name', 'Kebayoran Baru')->first();
        $menteng = District::where('name', 'Menteng')->first();
        $makasar = District::where('name', 'Makasar')->first();
        $cengkareng = District::where('name', 'Cengkareng')->first();

        $amenities = [
            ['district_id' => $tebet?->id, 'name' => 'Stasiun KRL Tebet', 'category' => 'krl', 'latitude' => -6.22650000, 'longitude' => 106.85820000],
            ['district_id' => $tebet?->id, 'name' => 'Stasiun KRL Manggarai', 'category' => 'krl', 'latitude' => -6.20990000, 'longitude' => 106.85020000],
            ['district_id' => $menteng?->id, 'name' => 'Stasiun KRL Sudirman', 'category' => 'krl', 'latitude' => -6.20230000, 'longitude' => 106.82350000],
            ['district_id' => $kebayoranBaru?->id, 'name' => 'Stasiun MRT Blok M BCA', 'category' => 'mrt', 'latitude' => -6.24430000, 'longitude' => 106.79790000],
            ['district_id' => $kebayoranBaru?->id, 'name' => 'Stasiun MRT ASEAN', 'category' => 'mrt', 'latitude' => -6.23890000, 'longitude' => 106.79970000],
            ['district_id' => $kebayoranBaru?->id, 'name' => 'Stasiun MRT Lebak Bulus', 'category' => 'mrt', 'latitude' => -6.28930000, 'longitude' => 106.77490000],
            ['district_id' => $menteng?->id, 'name' => 'Stasiun MRT Bundaran HI', 'category' => 'mrt', 'latitude' => -6.19250000, 'longitude' => 106.82280000],
            ['district_id' => $menteng?->id, 'name' => 'Stasiun MRT Dukuh Atas BNI', 'category' => 'mrt', 'latitude' => -6.20080000, 'longitude' => 106.82280000],
            ['district_id' => $tebet?->id, 'name' => 'Gerbang Tol Tebet 1', 'category' => 'toll', 'latitude' => -6.23960000, 'longitude' => 106.84510000],
            ['district_id' => $kebayoranBaru?->id, 'name' => 'Gerbang Tol Semanggi', 'category' => 'toll', 'latitude' => -6.21940000, 'longitude' => 106.81680000],
            ['district_id' => $makasar?->id, 'name' => 'Bandara Halim Perdanakusuma', 'category' => 'airport', 'latitude' => -6.26570000, 'longitude' => 106.89060000],
            ['district_id' => $cengkareng?->id, 'name' => 'Bandara Soekarno-Hatta', 'category' => 'airport', 'latitude' => -6.12750000, 'longitude' => 106.65370000],
        ];

        foreach ($amenities as $a) {
            Amenity::firstOrCreate(['name' => $a['name']], $a);
        }

        $this->call([
            AdminUserSeeder::class,
            PropertyListingSeeder::class,
        ]);
    }
}
