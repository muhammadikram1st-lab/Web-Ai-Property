<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\District;
use Illuminate\Http\JsonResponse;

class DistrictController extends Controller
{
    public function index(): JsonResponse
    {
        $districts = District::orderBy('city')->orderBy('name')->get(['id', 'name', 'city']);
        return response()->json([
            'status' => 'success',
            'data' => $districts,
        ]);
    }
}
