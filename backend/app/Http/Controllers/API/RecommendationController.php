<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\DonHang;
use App\Models\Sach;
use App\Services\GeminiService;
use Illuminate\Http\Request;

class RecommendationController extends Controller
{
     protected $gemini;

    public function __construct(GeminiService $gemini)
    {
        $this->gemini = $gemini;
    }
    public function recommend(Request $request)
    {
        $user = $request->user();
        $khachHang = $user->khachHang;
        if (!$khachHang) {
        return response()->json([
            'success' => false,
            'message' => 'Tài khoản chưa liên kết khách hàng.'
        ], 404);
     }
        $orders = DonHang::with('chitiet.Sach')
        ->where('khach_hang', $khachHang->khach_hang_id)
        ->get();
        $history = "";
        foreach ($orders as $order) {
            foreach ($order->chitiet as $item) {
                if ($item->Sach) {
                    $history .= "- " . $item->Sach->ten_sach . "\n";
                }
            }
        }
        $bookList = Sach::with(['loaiSach', 'tacGia'])->get();
        $books = "";
        foreach ($bookList as $book) {
            $books .= "- " . $book->ten_sach;
            if ($book->loaiSach) {
                $books .= " | Thể loại: " . $book->loaiSach->ten_loai;
            }
            if ($book->tacGia->isNotEmpty()) {
                $books .= " | Tác giả: " .
                    $book->tacGia->pluck('ten_tac_gia')->implode(', ');
            }
            $books .= "\n";
        }
        $result = $this->gemini->recommendBooks($history, $books);
        if (!$result['success']) {
            return response()->json($result, 500);
        }
        $recommendBooks = [];
        foreach ($result['recommendations'] as $item) {
            if(!isset($item['title']))
            {
                continue;
            }
            $book = Sach::with([
                'loaiSach',
                'tacGia'
            ])->where(
                'ten_sach',
                $item['title']
            )->first();
            if($book)
            {
                $recommendBooks[] = [
                    'sach_id'=>$book->sach_id,
                    'ten_sach'=>$book->ten_sach,
                    'gia'=>$book->gia,
                    'anh_bia'=>$book->anh_bia,
                    'mo_ta'=>$book->mo_ta,
                    'so_luong_ton'=>$book->so_luong_ton,
                    'the_loai'=>$book->loaiSach?->ten_loai,
                    'tac_gia'=>$book->tacGia
                        ->pluck('ten_tac_gia')
                        ->implode(', '),
                    'reason'=>
                        $item['reason'] ?? ''
                ];
            }
        }
            return response()->json([
                'success' => true,
                'books' => $recommendBooks
            ]);
        }
}
