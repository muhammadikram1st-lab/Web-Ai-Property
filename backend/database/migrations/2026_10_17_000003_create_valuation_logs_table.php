<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('valuation_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedInteger('district_id')->nullable();
            $table->string('address_text', 255)->nullable();
            $table->decimal('user_latitude', 10, 8);
            $table->decimal('user_longitude', 11, 8);

            // Physical building attributes (CP Ikram)
            $table->decimal('land_area', 8, 2);
            $table->decimal('building_area', 8, 2);
            $table->unsignedTinyInteger('bedrooms');
            $table->unsignedTinyInteger('bathrooms');
            $table->unsignedInteger('electricity_va');
            $table->unsignedTinyInteger('garage_code')->default(0);
            $table->unsignedTinyInteger('shm_code')->default(1);
            $table->unsignedTinyInteger('road_width_code')->default(1);
            $table->unsignedTinyInteger('floors')->default(1);

            // Calculated Geospatial Distances (km)
            $table->decimal('dist_mrt_km', 6, 2)->nullable();
            $table->decimal('dist_krl_km', 6, 2)->nullable();
            $table->decimal('dist_transjakarta_km', 6, 2)->nullable();
            $table->decimal('dist_toll_km', 6, 2)->nullable();
            $table->decimal('dist_water_km', 6, 2)->nullable();
            $table->decimal('dist_airport_km', 6, 2)->nullable();
            $table->decimal('dist_school_km', 6, 2)->nullable();
            $table->decimal('dist_hospital_km', 6, 2)->nullable();
            $table->decimal('dist_mall_km', 6, 2)->nullable();

            // AI Inference Results (XGBoost & KNN)
            $table->unsignedBigInteger('offered_price')->nullable();
            $table->unsignedBigInteger('predicted_fair_price');
            $table->unsignedBigInteger('price_lower_bound');
            $table->unsignedBigInteger('price_upper_bound');
            $table->string('risk_status', 20)->nullable(); // Fair, Overpriced, Undervalued
            $table->decimal('deviation_pct', 5, 2)->nullable();
            $table->json('top_factors_json')->nullable();

            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->timestamps();

            $table->index('created_at');
            $table->index('risk_status');
            $table->foreign('district_id')->references('id')->on('districts')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('valuation_logs');
    }
};
