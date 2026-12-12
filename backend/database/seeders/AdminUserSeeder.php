<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@valuasiproperti.id'],
            [
                'name' => 'Administrator Sistem',
                'role' => 'admin',
                'password' => Hash::make('AdminValuasi2026!'),
                'email_verified_at' => now(),
            ]
        );

        User::updateOrCreate(
            ['email' => 'member@valuasiproperti.id'],
            [
                'name' => 'Pengguna Terdaftar',
                'role' => 'user',
                'phone_whatsapp' => '081280001234',
                'password' => Hash::make('MemberValuasi2026!'),
                'email_verified_at' => now(),
            ]
        );
    }
}
