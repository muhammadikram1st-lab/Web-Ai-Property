<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 20)->default('user')->after('email')->index();
            $table->string('google_id', 120)->nullable()->unique()->after('role');
            $table->text('avatar_url')->nullable()->after('google_id');
            $table->string('phone_whatsapp', 30)->nullable()->after('avatar_url');
            $table->string('password')->nullable()->change();
        });

        Schema::table('valuation_logs', function (Blueprint $table) {
            $table->foreignId('user_id')
                ->nullable()
                ->after('id')
                ->constrained('users')
                ->nullOnDelete();
        });

        Schema::table('property_listings', function (Blueprint $table) {
            $table->foreignId('user_id')
                ->nullable()
                ->after('id')
                ->constrained('users')
                ->nullOnDelete();
            $table->string('verification_status', 25)
                ->default('approved')
                ->after('source')
                ->index();
            $table->text('description')->nullable()->after('certificate_label');
            $table->string('contact_whatsapp', 30)->nullable()->after('description');
            $table->text('admin_note')->nullable()->after('contact_whatsapp');
            $table->unsignedBigInteger('sold_price')->nullable()->after('admin_note');
            $table->timestamp('sold_at')->nullable()->after('sold_price');
            $table->foreignId('verified_by')->nullable()->after('sold_at')->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable()->after('verified_by');
            $table->boolean('included_in_training')->default(false)->after('verified_at');
        });

        Schema::create('saved_listings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedInteger('property_listing_id');
            $table->timestamps();

            $table->unique(['user_id', 'property_listing_id']);
            $table->foreign('property_listing_id')
                ->references('id')
                ->on('property_listings')
                ->cascadeOnDelete();
        });

        Schema::create('model_training_runs', function (Blueprint $table) {
            $table->id();
            $table->string('version_tag', 50)->index();
            $table->foreignId('triggered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('base_sample_count')->default(0);
            $table->unsignedInteger('added_verified_count')->default(0);
            $table->decimal('old_r2', 6, 4)->nullable();
            $table->decimal('new_r2', 6, 4)->nullable();
            $table->decimal('old_mape', 6, 2)->nullable();
            $table->decimal('new_mape', 6, 2)->nullable();
            $table->string('artifact_path', 255)->nullable();
            $table->string('snapshot_path', 255)->nullable();
            $table->string('status', 25)->default('candidate')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('model_training_runs');
        Schema::dropIfExists('saved_listings');

        Schema::table('property_listings', function (Blueprint $table) {
            $table->dropConstrainedForeignId('verified_by');
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn([
                'verification_status',
                'description',
                'contact_whatsapp',
                'admin_note',
                'sold_price',
                'sold_at',
                'verified_at',
                'included_in_training',
            ]);
        });

        Schema::table('valuation_logs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['google_id']);
            $table->dropColumn(['role', 'google_id', 'avatar_url', 'phone_whatsapp']);
        });
    }
};
