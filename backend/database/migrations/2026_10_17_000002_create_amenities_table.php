<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('amenities', function (Blueprint $table) {
            $table->increments('id');
            $table->unsignedInteger('district_id')->nullable();
            $table->string('name', 150)->comment('Nama fasilitas publik / landmark');
            $table->string('category', 50)->comment('mrt, krl, transjakarta, toll, school, hospital, mall, water, airport');
            $table->decimal('latitude', 10, 8);
            $table->decimal('longitude', 11, 8);
            $table->timestamps();

            $table->index('category');
            $table->index(['latitude', 'longitude']);
            $table->foreign('district_id')->references('id')->on('districts')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('amenities');
    }
};
