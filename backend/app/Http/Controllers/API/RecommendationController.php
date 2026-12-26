<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Services\RecommendationService;
use Illuminate\Http\Request;

class RecommendationController extends Controller
{
    protected RecommendationService $recommendationService;

    public function __construct(RecommendationService $recommendationService)
    {
        $this->recommendationService = $recommendationService;
    }

    public function recommend(Request $request)
    {
        $validated = $request->validate([
            'prompt'  => 'required|string|max:500',
            'history' => 'nullable|array|max:10',
        ]);

        $history = $validated['history'] ?? [];
        $result  = $this->recommendationService->getRecommendedBooks(
            $validated['prompt'],
            $history
        );

        $statusCode = ($result['success'] ?? false) ? 200 : 500;

        return response()->json($result, $statusCode);
    }
}
