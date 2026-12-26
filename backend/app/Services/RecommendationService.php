<?php

namespace App\Services;

use App\Models\Sach;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class RecommendationService
{
    public function getRecommendedBooks(string $userPrompt, array $history = []): array
    {
        try {
            $apiKey = config('services.gemini.api_key') ?? env('GEMINI_API_KEY');

            // Ép tên model về gemini-3.5-flash-lite
            $modelRaw = config('services.gemini.model') ?: env('GEMINI_MODEL', 'gemini-3.5-flash-lite');
            if (empty($modelRaw) || str_contains($modelRaw, '1.5') || str_contains($modelRaw, '2.5')) {
                $modelRaw = 'gemini-3.5-flash-lite';
            }

            $model = str_replace('models/', '', trim($modelRaw));

            if (!$apiKey) {
                return [
                    'success' => false,
                    'message' => 'Chưa cấu hình GEMINI_API_KEY trên server.'
                ];
            }

            // 1. Lấy danh sách sách ứng viên (giới hạn 35 cuốn)
            $books = Sach::with(['loaiSach', 'tacGia'])
                ->limit(35)
                ->get();

            if ($books->isEmpty()) {
                return [
                    'success' => true,
                    'reply'   => 'Hiện tại cửa hàng chưa có sách nào trong hệ thống để gợi ý.',
                    'books'   => []
                ];
            }

            // 2. Tạo danh sách ngữ cảnh cho Gemini
            $bookMap = [];
            $contextLines = [];

            foreach ($books as $book) {
                $bookId = $book->sach_id ?? $book->id;
                $bookMap[(int) $bookId] = $book;

                $tenSach = $book->ten_sach ?? 'Không rõ tên';

                // --- Xử lý an toàn cho Thể loại ---
                $theLoai = 'Chưa phân loại';
                if (!empty($book->loaiSach)) {
                    if ($book->loaiSach instanceof \Illuminate\Support\Collection) {
                        $theLoai = $book->loaiSach->pluck('ten_loai_sach')
                            ->filter()
                            ->implode(', ');
                        if (!$theLoai) {
                            $theLoai = $book->loaiSach->pluck('ten_loai')->filter()->implode(', ');
                        }
                    } else {
                        $theLoai = $book->loaiSach->ten_loai_sach ?? $book->loaiSach->ten_loai ?? 'Chưa phân loại';
                    }
                }

                // --- Xử lý an toàn cho Tác giả ---
                $tacGia = 'Không rõ tác giả';
                if (!empty($book->tacGia)) {
                    if ($book->tacGia instanceof \Illuminate\Support\Collection) {
                        $tacGia = $book->tacGia->pluck('ten_tac_gia')
                            ->filter()
                            ->implode(', ');
                        if (!$tacGia) {
                            $tacGia = $book->tacGia->pluck('ten')->filter()->implode(', ');
                        }
                    } else {
                        $tacGia = $book->tacGia->ten_tac_gia ?? $book->tacGia->ten ?? 'Không rõ tác giả';
                    }
                }

                $gia      = number_format((float) ($book->gia ?? $book->gia_ban ?? 0));
                $moTaNgan = mb_substr(trim(strip_tags($book->mo_ta ?? '')), 0, 160);

                $contextLines[] = "- ID: {$bookId} | Tên: {$tenSach} | Thể loại: {$theLoai} | Tác giả: {$tacGia} | Giá: {$gia}đ | Mô tả: {$moTaNgan}";
            }

            $catalogText = implode("\n", $contextLines);

            // 3. System instruction quy định rõ cách chọn & trả JSON
            $systemInstruction = implode("\n", [
                "Bạn là nhân viên tư vấn sách của cửa hàng BookOne.",
                "Chỉ được chọn sách có ID nằm trong DANH SÁCH SÁCH bên dưới. Tuyệt đối không bịa ID không có trong danh sách.",
                "Nếu khách mô tả chung chung hoặc chưa có sách khớp hẳn, hãy chọn 1-3 cuốn gần nhất và gợi ý thêm cách mô tả rõ hơn.",
                "Luôn trả về JSON hợp lệ theo schema:",
                '{"reply": "string (tư vấn ngắn gọn, tự nhiên bằng tiếng Việt)", "recommended_book_ids": [number]}'
            ]);

            // 4. Ghép lịch sử hội thoại ngắn + câu hỏi hiện tại
            $contents = [];
            foreach (array_slice($history, -6) as $msg) {
                $role = ($msg['sender'] ?? '') === 'user' ? 'user' : 'model';
                $text = trim((string) ($msg['text'] ?? ''));
                if ($text !== '') {
                    $contents[] = [
                        'role'  => $role,
                        'parts' => [['text' => $text]]
                    ];
                }
            }

            $contents[] = [
                'role'  => 'user',
                'parts' => [[
                    'text' => "DANH SÁCH SÁCH:\n{$catalogText}\n\nYÊU CẦU CỦA KHÁCH: {$userPrompt}"
                ]]
            ];

            // 5. Gọi Gemini API
            $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

            $response = Http::timeout(25)
                ->acceptJson()
                ->post($url, [
                    'systemInstruction' => [
                        'parts' => [['text' => $systemInstruction]]
                    ],
                    'contents' => $contents,
                    'generationConfig' => [
                        'responseMimeType' => 'application/json',
                        'temperature'      => 0.35,
                        'responseSchema'   => [
                            'type' => 'OBJECT',
                            'properties' => [
                                'reply' => ['type' => 'STRING'],
                                'recommended_book_ids' => [
                                    'type'  => 'ARRAY',
                                    'items' => ['type' => 'INTEGER']
                                ]
                            ],
                            'required' => ['reply', 'recommended_book_ids']
                        ]
                    ]
                ]);

            if (!$response->successful()) {
                Log::warning('Gemini API error', [
                    'status' => $response->status(),
                    'body'   => $response->body()
                ]);
                return [
                    'success' => false,
                    'message' => 'Dịch vụ gợi ý AI đang bận, vui lòng thử lại.'
                ];
            }

            $rawText = $response->json('candidates.0.content.parts.0.text', '');

            // Làm sạch markdown nếu Gemini trả về dạng ```json ... ```
            $cleanText = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', trim($rawText));
            $parsed    = json_decode($cleanText, true);

            if (!is_array($parsed)) {
                return [
                    'success' => true,
                    'reply'   => trim($rawText) ?: 'Mình đã nhận được yêu cầu của bạn.',
                    'books'   => []
                ];
            }

            // 6. Lọc đúng các sách tồn tại trong danh sách đã đưa cho AI (tối đa 4 cuốn)
            $ids = collect($parsed['recommended_book_ids'] ?? [])
                ->map(fn($id) => (int) $id)
                ->unique()
                ->take(4);

            $matchedBooks = [];
            foreach ($ids as $id) {
                if (isset($bookMap[$id])) {
                    $matchedBooks[] = $bookMap[$id];
                }
            }

            return [
                'success' => true,
                'reply'   => $parsed['reply'] ?? 'Dưới đây là sách phù hợp với mô tả của bạn:',
                'books'   => $matchedBooks
            ];
        } catch (\Throwable $e) {
            Log::error('RecommendationService exception: ' . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi xử lý yêu cầu tìm sách.'
            ];
        }
    }
}
