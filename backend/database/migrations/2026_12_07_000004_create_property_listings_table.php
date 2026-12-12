<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('property_listings', function (Blueprint $table) {
            $table->increments('id');
            $table->string('external_id', 100)->unique();
            $table->string('source', 50)->default('Rumah123');
            $table->string('title', 255);
            $table->unsignedBigInteger('price');
            $table->string('price_display', 80)->nullable();
            $table->unsignedInteger('district_id')->nullable();
            $table->string('district_name', 100)->index();
            $table->string('city_name', 100)->index();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 11, 7);
            $table->decimal('land_area', 8, 1);
            $table->decimal('building_area', 8, 1);
            $table->unsignedTinyInteger('bedrooms')->default(2);
            $table->unsignedTinyInteger('bathrooms')->default(1);
            $table->unsignedInteger('electricity_va')->default(2200);
            $table->unsignedTinyInteger('garage_code')->default(1);
            $table->unsignedTinyInteger('shm_code')->default(1);
            $table->unsignedTinyInteger('road_width_code')->default(2);
            $table->unsignedTinyInteger('floors')->default(1);
            $table->string('certificate_label', 50)->default('SHM');
            $table->text('image_url')->nullable();
            $table->text('source_url')->nullable();
            $table->timestamps();

            $table->index(['latitude', 'longitude']);
            $table->index('price');
            $table->foreign('district_id')->references('id')->on('districts')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_listings');
    }
};
