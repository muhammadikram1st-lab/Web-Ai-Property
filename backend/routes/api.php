<?php

use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminMlopsController;
use App\Http\Controllers\Api\AmenityController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DistrictController;
use App\Http\Controllers\Api\PropertyListingController;
use App\Http\Controllers\Api\UserActivityController;
use App\Http\Controllers\Api\UserListingController;
use App\Http\Controllers\Api\ValuationController;
use Illuminate\Support\Facades\Route;

// Public Authentication Endpoints
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/google', [AuthController::class, 'googleLogin']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::patch('/profile', [AuthController::class, 'updateProfile']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// Authenticated User Activity & Listing Endpoints
Route::middleware('auth:sanctum')->prefix('me')->group(function () {
    Route::get('/valuations', [UserActivityController::class, 'valuations']);
    Route::delete('/valuations/{id}', [UserActivityController::class, 'deleteValuation']);
    Route::get('/saved-listings', [UserActivityController::class, 'savedListings']);
    Route::post('/saved-listings/{listingId}/toggle', [UserActivityController::class, 'toggleSavedListing']);

    Route::get('/listings', [UserListingController::class, 'index']);
    Route::post('/listings/price-check', [UserListingController::class, 'priceCheck']);
    Route::post('/listings', [UserListingController::class, 'store']);
    Route::post('/listings/{id}/update', [UserListingController::class, 'update']);
    Route::post('/listings/{id}/sold', [UserListingController::class, 'markSold']);
    Route::post('/listings/{id}/withdraw', [UserListingController::class, 'withdraw']);
});

// Administrator Dashboard Endpoints (Protected by Sanctum + Admin Role Middleware)
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/overview', [AdminDashboardController::class, 'overview']);
    Route::get('/listings', [AdminDashboardController::class, 'listings']);
    Route::post('/listings/{id}/verify', [AdminDashboardController::class, 'verifyListing']);

    Route::get('/ml/status', [AdminMlopsController::class, 'status']);
    Route::post('/ml/evaluate', [AdminMlopsController::class, 'evaluateNewData']);
    Route::post('/ml/retrain', [AdminMlopsController::class, 'retrain']);
    Route::post('/ml/promote', [AdminMlopsController::class, 'promote']);
    Route::delete('/ml/versions/{versionTag}', [AdminMlopsController::class, 'deleteVersion']);

    Route::post('/datasets/snapshots', [AdminMlopsController::class, 'createManualSnapshot']);
    Route::get('/datasets/export', [AdminMlopsController::class, 'exportDataset']);
});

// Public Platform Endpoints
Route::get('/districts', [DistrictController::class, 'index']);
Route::get('/amenities', [AmenityController::class, 'index']);
Route::get('/listings', [PropertyListingController::class, 'index']);
Route::get('/listings/comparables', [PropertyListingController::class, 'comparables']);
Route::get('/market-analytics', [PropertyListingController::class, 'marketAnalytics']);

Route::post('/valuations', [ValuationController::class, 'evaluate']);
Route::get('/valuations/history', [ValuationController::class, 'history']);
Route::get('/valuations/{id}', [ValuationController::class, 'show']);
