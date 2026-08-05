<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class GeminiService
{
    public function recommendBooks($history, $books)
    {
        
        $prompt = <<<PROMPT
        Bạn là chuyên gia tư vấn sách.
        Lịch sử mua của khách:
        $history
        Danh sách sách hiện có:
        $books
        Hãy gợi ý 5 cuốn sách phù hợp nhất.
        Yêu cầu:
        - Chỉ chọn sách có trong danh sách trên.
        - Giải thích ngắn gọn.
        - Trả về đúng định dạng JSON.

        Ví dụ:

        [
            {
                "title": "Atomic Habits",
                "reason": "Phù hợp với sở thích đọc sách phát triển bản thân."
            }
        ]  
        PROMPT;
        $url =
            "https://generativelanguage.googleapis.com/v1beta/models/"
            . config('services.gemini.model')
            . ":generateContent?key="
            . config('services.gemini.key');

       $response = Http::timeout(60)->post($url, [
            "contents" => [
                [
                    "parts" => [
                        [
                            "text" => $prompt
                        ]
                    ]
                ]
            ]
        ]);

        if (!$response->successful()) {
            return [
                "success" => false,
                "status" => $response->status(),
                "error" => $response->json()
            ];
        }
        $data = $response->json();
        $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        $text = trim($text);
        $text = preg_replace('/^```json\s*/', '', $text);
        $text = preg_replace('/^```\s*/', '', $text);
        $text = preg_replace('/\s*```$/', '', $text);
        $recommendations = json_decode($text, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            return [
                'success' => false,
                'error' => 'Gemini trả về JSON không hợp lệ.',
                'raw' => $text
            ];
        }
        
        return [
            'success' => true,
            'recommendations' => $recommendations
        ];

    }
}