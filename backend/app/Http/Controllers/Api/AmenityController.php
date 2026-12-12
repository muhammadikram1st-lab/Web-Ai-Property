<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Amenity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AmenityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Amenity::with('district');

        if ($request->has('category') && !empty($request->category)) {
            $query->where('category', $request->category);
        }

        $amenities = $query->get();

        return response()->json([
            'status' => 'success',
            'data' => $amenities,
        ]);
    }
}
