<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ValuationLog extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'id',
        'user_id',
        'district_id',
        'address_text',
        'user_latitude',
        'user_longitude',
        'land_area',
        'building_area',
        'bedrooms',
        'bathrooms',
        'electricity_va',
        'garage_code',
        'shm_code',
        'road_width_code',
        'floors',
        'dist_mrt_km',
        'dist_krl_km',
        'dist_transjakarta_km',
        'dist_toll_km',
        'dist_water_km',
        'dist_airport_km',
        'dist_school_km',
        'dist_hospital_km',
        'dist_mall_km',
        'offered_price',
        'predicted_fair_price',
        'price_lower_bound',
        'price_upper_bound',
        'risk_status',
        'deviation_pct',
        'top_factors_json',
        'ip_address',
        'user_agent',
    ];

    protected $casts = [
        'top_factors_json' => 'array',
        'user_latitude' => 'float',
        'user_longitude' => 'float',
        'land_area' => 'float',
        'building_area' => 'float',
        'dist_mrt_km' => 'float',
        'dist_krl_km' => 'float',
        'dist_transjakarta_km' => 'float',
        'dist_toll_km' => 'float',
        'dist_water_km' => 'float',
        'dist_airport_km' => 'float',
        'dist_school_km' => 'float',
        'dist_hospital_km' => 'float',
        'dist_mall_km' => 'float',
        'offered_price' => 'integer',
        'predicted_fair_price' => 'integer',
        'price_lower_bound' => 'integer',
        'price_upper_bound' => 'integer',
        'deviation_pct' => 'float',
    ];

    public function district(): BelongsTo
    {
        return $this->belongsTo(District::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
