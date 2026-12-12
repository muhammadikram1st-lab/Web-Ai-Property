<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PropertyListing extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'external_id',
        'source',
        'verification_status',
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
        'description',
        'contact_whatsapp',
        'admin_note',
        'sold_price',
        'sold_at',
        'verified_by',
        'verified_at',
        'included_in_training',
        'image_url',
        'source_url',
    ];

    protected $casts = [
        'price' => 'integer',
        'sold_price' => 'integer',
        'latitude' => 'float',
        'longitude' => 'float',
        'land_area' => 'float',
        'building_area' => 'float',
        'bedrooms' => 'integer',
        'bathrooms' => 'integer',
        'electricity_va' => 'integer',
        'garage_code' => 'integer',
        'shm_code' => 'integer',
        'road_width_code' => 'integer',
        'floors' => 'integer',
        'included_in_training' => 'boolean',
        'sold_at' => 'datetime',
        'verified_at' => 'datetime',
    ];

    public function scopePublicActive(Builder $query): Builder
    {
        return $query->where('verification_status', 'approved');
    }

    public function district(): BelongsTo
    {
        return $this->belongsTo(District::class);
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
