<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\KhachHang;
use Illuminate\Foundation\Auth\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Nette\Schema\ValidationException;

class KhachHangController extends Controller
{
    public function index()
    {
        KhachHang::with([
        'taiKhoan.loaiNguoiDung'
        ])->paginate(20);

    }
    public function show($id)
    {
        $khachHang = KhachHang::with('taiKhoan.loaiNguoiDung')->find($id);
        
        if (!$khachHang) {
            return response()->json(['success' => false, 'message' => 'Không tìm thấy khách hàng'], 404);
        }
        
        return response()->json($khachHang, 200);
    }
    public function update(Request $request, $id)
    {
        $khachHang = KhachHang::find($id);
        if (!$khachHang) {
            return response()->json(['success' => false, 'message' => 'Không tìm thấy khách hàng'], 404);
        }
        
        $validatedData = $request->validate([
            'ten_khach_hang' => 'sometimes|string|max:30',
            'email'          => 'sometimes|email|max:30|unique:khachhang,email,' . $id . ',khach_hang_id',
            'so_dien_thoai'  => 'sometimes|string|max:10|unique:khachhang,so_dien_thoai,' . $id . ',khach_hang_id',
            'dia_chi'        => 'sometimes|string|max:255',
            'gioi_tinh'      => 'nullable|string|max:10',
            'nam_sinh'       => 'nullable|date',
        ]);

        $khachHang->update($validatedData);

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

        // Truy vấn trực tiếp vào model KhachHang dựa trên cột so_dien_thoai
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
                'khach_hang_id' => $customer->khach_hang_id,
                'tai_khoan_id'    => $customer->tai_khoan_id,
                'ten_khach_hang' => $customer->ten_khach_hang,
                'so_dien_thoai' => $customer->so_dien_thoai,
                'email' => $customer->email,
                'dia_chi' => $customer->dia_chi,
            ]
        ], 200);
    }
}
