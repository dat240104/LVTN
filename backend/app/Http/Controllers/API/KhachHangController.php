<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\KhachHang;
use Illuminate\Http\Request;

class KhachHangController extends Controller
{
    public function index()
    {
        $khachHangs = KhachHang::with([
            'taiKhoan.loaiNguoiDung'
        ])->paginate(20);

        return response()->json(['success' => true, 'data' => $khachHangs], 200);
    }

    public function show($id)
    {
        // Tìm theo khach_hang_id HOẶC tai_khoan_id
        $khachHang = KhachHang::with('taiKhoan.loaiNguoiDung')
            ->where('khach_hang_id', $id)
            ->orWhere('tai_khoan_id', $id)
            ->first();

        if (!$khachHang) {
            return response()->json(['success' => false, 'message' => 'Không tìm thấy khách hàng'], 404);
        }

        return response()->json($khachHang, 200);
    }

    public function update(Request $request, $id)
    {
        // 1. Tìm theo khach_hang_id HOẶC tai_khoan_id
        $khachHang = KhachHang::where('khach_hang_id', $id)
            ->orWhere('tai_khoan_id', $id)
            ->first();

        if (!$khachHang) {
            return response()->json(['success' => false, 'message' => 'Không tìm thấy khách hàng'], 404);
        }

        $khId = $khachHang->khach_hang_id;

        // 2. Validate dữ liệu linh hoạt với thông tin từ Frontend gửi lên
        $validatedData = $request->validate([
            'ho_ten'         => 'sometimes|string|max:255',
            'ten_khach_hang' => 'sometimes|string|max:255',
            'so_dien_thoai'  => 'sometimes|string|max:20|unique:khachhang,so_dien_thoai,' . $khId . ',khach_hang_id',
            'dia_chi'        => 'nullable|string|max:255',
            'email'          => 'nullable|email|max:100',
            'gioi_tinh'      => 'nullable|string|max:10',
            'nam_sinh'       => 'nullable|date',
        ]);

        // Mapping các key linh hoạt giữa ho_ten / ten_khach_hang
        $updateData = [];
        if ($request->has('ho_ten')) {
            $updateData['ho_ten'] = $request->ho_ten;
        } elseif ($request->has('ten_khach_hang')) {
            $updateData['ho_ten'] = $request->ten_khach_hang;
        }

        if ($request->has('so_dien_thoai')) {
            $updateData['so_dien_thoai'] = $request->so_dien_thoai;
        }

        if ($request->has('dia_chi')) {
            $updateData['dia_chi'] = $request->dia_chi;
        }

        if ($request->has('gioi_tinh')) {
            $updateData['gioi_tinh'] = $request->gioi_tinh;
        }

        if ($request->has('nam_sinh')) {
            $updateData['nam_sinh'] = $request->nam_sinh;
        }

        $khachHang->update($updateData);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật thông tin cá nhân thành công',
            'data'    => $khachHang
        ], 200);
    }

    public function findByPhone(Request $request)
    {
        $phone = $request->query('phone');

        if (!$phone) {
            return response()->json([
                'success' => false,
                'message' => 'Vui lòng cung cấp số điện thoại cần tìm.'
            ], 400);
        }

        $customer = KhachHang::where('so_dien_thoai', $phone)->first();

        if (!$customer) {
            return response()->json([
                'success' => false,
                'message' => 'Không tìm thấy khách hàng thành viên với số điện thoại này.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'khach_hang_id'  => $customer->khach_hang_id,
                'tai_khoan_id'   => $customer->tai_khoan_id,
                'ho_ten'         => $customer->ho_ten,
                'so_dien_thoai'  => $customer->so_dien_thoai,
                'email'          => $customer->email,
                'dia_chi'        => $customer->dia_chi,
            ]
        ], 200);
    }
}
