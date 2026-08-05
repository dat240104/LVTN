<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\GioHang;
use App\Models\GioHangItem;
use App\Models\KhachHang;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class GioHangController extends Controller
{

    public function index(Request $request)
    {
        $user = $request->user();
        $khachHangId = $user->khach_hang_id;
        if (!$khachHangId) {
            $taiKhoanId = $user->tai_khoan_id ?? $user->id;
            $khachHang = KhachHang::where('tai_khoan_id', $taiKhoanId)->first();
            if ($khachHang) {
                $khachHangId = $khachHang->khach_hang_id;
            }
        }
        if (!$khachHangId) {
            return response()->json([
                'success' => false,
                'message' => 'Không tìm thấy thông tin khách hàng tương ứng với tài khoản này.'
            ], 403);
        }

        try {
            $giohang = GioHang::firstOrCreate(
                ['khach_hang_id' => $khachHangId]
            );

            // 🛠️ FIX: Load thêm 'Sach.chienDich.maGiamGias' và 'Sach.tacGia'
            $items = GioHangItem::with(['Sach.chienDich.maGiamGias', 'Sach.tacGia'])
                ->where('gio_hang', $giohang->gio_hang_id)
                ->get();

            $tongTienThanhToan = 0;

            // Xử lý tính toán lại giá khuyến mãi cho từng item trong giỏ hàng
            $items->transform(function ($item) use (&$tongTienThanhToan) {
                $sach = $item->Sach;
                $phanTramSale = 0;

                if ($sach && $sach->chienDich && $sach->chienDich->maGiamGias) {
                    $maGiam = $sach->chienDich->maGiamGias->first();
                    if ($maGiam) {
                        $ngayBatDau = $sach->chienDich->ngay_bat_dau ?? null;
                        $ngayKetThuc = $sach->chienDich->ngay_ket_thuc ?? null;
                        
                        // Kiểm tra thời hạn chiến dịch khuyến mãi
                        if (!$ngayBatDau || !$ngayKetThuc || now()->between($ngayBatDau, $ngayKetThuc)) {
                            $phanTramSale = (float) $maGiam->phan_tram_giam;
                        }
                    }
                }

                $giaGoc = (float) ($sach->gia ?? 0);
                $giaBanThucTe = $phanTramSale > 0 ? $giaGoc * (1 - $phanTramSale / 100) : $giaGoc;
                
                $item->don_gia = $giaBanThucTe;
                $sach->gia_ban = $giaBanThucTe;
                $sach->phan_tram_sale = $phanTramSale;
                
                $item->thanh_tien = $giaBanThucTe * $item->so_luong;
                $tongTienThanhToan += $item->thanh_tien;

                return $item;
            });

            $giohang->chitietgiohangs = $items;

            return response()->json([
                'success' => true,
                'data' => [
                    'thong_tin_gio_hang'   => $giohang,
                    'tong_tien_thanh_toan' => $tongTienThanhToan
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Hệ thống gặp sự cố khi tải dữ liệu giỏ hàng.',
                'error'   => $e->getMessage()
            ], 500);
        }
    }
    public function store(Request $request)
    {
        $validated = $request->validate([
            'khach_hang_id' => 'required|exists:khachhang,khach_hang_id|unique:giohang,khach_hang_id'
        ]);
        try {
            $giohang = GioHang::create($validated);
            return response()->json([
                'success' => true,
                'message' => 'Đã tạo giỏ hàng thành công.',
                'data'    => $giohang
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi tạo giỏ hàng: ' . $e->getMessage()
            ], 500);
        }
    }
    public function update(Request $request, $id)
    {
        // Khắc phục lỗi: Tìm kiếm chính xác theo cột khóa chính 'gio_hang_id' thay vì find() mặc định
        $giohang = GioHang::where('gio_hang_id', $id)->first();
        if (!$giohang) {
            return response()->json([
                'success' => false,
                'message' => 'Giỏ hàng không tồn tại.'
            ], 404);
        }
        $validated = $request->validate([
            'khach_hang_id' => 'required|exists:khachhang,khach_hang_id|unique:giohang,khach_hang_id,' . $id . ',gio_hang_id'
        ]);
        $giohang->update($validated);
        return response()->json([
            'success' => true,
            'message' => 'Đã cập nhật thông tin giỏ hàng.',
            'data'    => $giohang
        ]);
    }
    public function destroy($id)
    {
        $giohang = GioHang::where('gio_hang_id', $id)->first();
        if (!$giohang) {
            return response()->json([
                'success' => false,
                'message' => 'Giỏ hàng không tồn tại.'
            ], 404);
        }
        $giohang->delete();
        return response()->json([
            'success' => true,
            'message' => 'Đã xóa giỏ hàng thành công.'
        ]);
    }
}