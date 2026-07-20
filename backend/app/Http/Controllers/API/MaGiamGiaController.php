<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\MaGiamGia;
use App\Models\Sach;
use Illuminate\Http\Request;

class MaGiamGiaController extends Controller
{

    public function index()
    {
        $maGiamGia = MaGiamGia::with('chienDich')->get();

        return response()->json([
            'success' => true,
            'data' => $maGiamGia
        ]);
    }
    public function store(Request $request)
    {
            $validated = $request->validate([
            'chien_dich_id' => 'nullable|integer',
            'code' => 'required|string|max:50|unique:ma_giam_gia,code',
            'phan_tram_giam' => 'required|numeric|min:0|max:100',
            'so_luong_con_lai' => 'required|integer|min:1',
            'ngay_bat_dau' => 'required|date|after_or_equal:today',
            'ngay_ket_thuc' => 'required|date|after_or_equal:ngay_bat_dau',
        ], [
            'phan_tram_giam.max' => 'Phần trăm giảm giá không được vượt quá 100%.',
            'phan_tram_giam.min' => 'Phần trăm giảm giá không được nhỏ hơn 0%.',
            'so_luong_con_lai.min' => 'Số lượng phải lớn hơn 0.',
            'ngay_bat_dau.after_or_equal' => 'Ngày bắt đầu không được nhỏ hơn ngày hiện tại.',
            'ngay_ket_thuc.after_or_equal' => 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
        ]);
        $maGiamGia = MaGiamGia::create($validated);
        return response()->json([
            'success' => true,
            'message' => 'Thêm mã giảm giá thành công',
            'data' => $maGiamGia
        ], 201);
    }
    public function show(string $id)
    {
        $maGiamGia = MaGiamGia::with('chienDich')
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $maGiamGia
        ]);
    }
    public function update(Request $request, string $id)
    {
        $maGiamGia = MaGiamGia::findOrFail($id);
        $validated = $request->validate([
            'chien_dich_id' => 'nullable|integer',
            'code' => 'required|string|max:50|unique:ma_giam_gia,code,' . $id . ',ma_id',
            'phan_tram_giam' => 'required|numeric|min:0|max:100',
            'so_luong_con_lai' => 'required|integer|min:1',
            'ngay_bat_dau' => 'required|date|after_or_equal:today',
            'ngay_ket_thuc' => 'required|date|after_or_equal:ngay_bat_dau',
        ], [
            'phan_tram_giam.max' => 'Phần trăm giảm giá không được vượt quá 100%.',
            'phan_tram_giam.min' => 'Phần trăm giảm giá không được nhỏ hơn 0%.',
            'so_luong_con_lai.min' => 'Số lượng phải lớn hơn 0.',
            'ngay_bat_dau.after_or_equal' => 'Ngày bắt đầu không được nhỏ hơn ngày hiện tại.',
            'ngay_ket_thuc.after_or_equal' => 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
        ]);

        $maGiamGia->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật mã giảm giá thành công',
            'data' => $maGiamGia
        ]);
    }
    public function destroy(string $id)
    {
        $maGiamGia = MaGiamGia::findOrFail($id);

        $maGiamGia->delete();

        return response()->json([
            'success' => true,
            'message' => 'Xóa mã giảm giá thành công'
        ]);
    }
    public function getAvailableCoupons()
    {
        $coupons = MaGiamGia::with('chienDich')
            ->where('so_luong_con_lai', '>', 0)
            ->whereDate('ngay_bat_dau', '<=', now())
            ->whereDate('ngay_ket_thuc', '>=', now())
            ->get();

        return response()->json([
            'success' => true,
            'data' => $coupons
        ]);
    }
    public function Khuyenmai(Request $request) {
        $sachs = Sach::with(['chienDich.khuyenMai' => function($query) {
            $query->where('ngay_bat_dau', '<=', now())
                ->where('ngay_ket_thuc', '>=', now());
        }])
        ->whereNotNull('chien_dich_id')
        ->get();
        $data = $sachs->map(function ($sach) {
            $giaGoc = $sach->gia_goc;
            $giaHienTai = $giaGoc;

            if ($sach->chienDich && $sach->chienDich->khuyenMai) {
                $km = $sach->chienDich->khuyenMai;
                $giaHienTai = ($km->loai == 'phan_tram')
                    ? $giaGoc * (1 - $km->gia_tri / 100)
                    : $giaGoc - $km->gia_tri;
            }
            return [
                'sach_id' => $sach->id,
                'ten_sach' => $sach->ten_sach,
                'gia_goc' => $giaGoc,
                'gia_khuyen_mai' => $giaHienTai,
                'ten_chien_dich' => $sach->chienDich->ten_chien_dich ?? null,
                'phan_tram_giam' => ($sach->chienDich->khuyenMai->loai == 'phan_tram') ? $sach->chienDich->khuyenMai->gia_tri : 0
            ];
        });
        return response()->json($data);
    }
}