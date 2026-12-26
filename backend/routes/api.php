<?php

use App\Http\Controllers\API\AdminController;
use App\Http\Controllers\API\ImageController;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\ChienDichController;
use App\Http\Controllers\API\SachController;
use App\Http\Controllers\API\LoaiSachController;
use App\Http\Controllers\API\GioHangController;
use App\Http\Controllers\API\DonHangController;
use App\Http\Controllers\API\GioHang_ItemController;
use App\Http\Controllers\API\KhachHangController;
use App\Http\Controllers\API\LoaiNguoiDungController;
use App\Http\Controllers\API\MaGiamGiaController;
use App\Http\Controllers\API\NhaCungCapController;
use App\Http\Controllers\API\NhanVienController;
use App\Http\Controllers\API\PhieuNhapController;
use App\Http\Controllers\API\PhieuXuatController;
use App\Http\Controllers\API\PhuongThucThanhToanController;
use App\Http\Controllers\API\RecommendationController;
use App\Http\Controllers\API\TacGiaController;

// Public Auth
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);
Route::post('/registerNhanVien', [AuthController::class, 'registerNhanVien']);

// Public Sách & Loại sách
Route::get('/sach/filter', [SachController::class, 'filter']);
Route::get('/sach/search', [SachController::class, 'search']);
Route::get('/sach/suggest', [SachController::class, 'suggest']);
Route::get('/sach', [SachController::class, 'index']);
Route::get('/sach/{id}', [SachController::class, 'show']);
Route::get('/ton-kho', [SachController::class, 'tonKho']);

Route::get('/loaisach', [LoaiSachController::class, 'index']);
Route::get('/loaisach/{id}', [LoaiSachController::class, 'show']);

// Public AI Recommendation (Chatbot)
Route::post('/recommend', [RecommendationController::class, 'recommend']);

// Public Loại người dùng & Phương thức
Route::post('/themloainguoidung', [LoaiNguoiDungController::class, 'store']);
Route::get('/chitietloainguoidung/{id}', [LoaiNguoiDungController::class, 'show']);
Route::put('/sualoainguoidung/{id}', [LoaiNguoiDungController::class, 'update']);
Route::delete('/xoaloainguoidung/{id}', [LoaiNguoiDungController::class, 'destroy']);

Route::post('/themphuongthuc', [PhuongThucThanhToanController::class, 'store']);
Route::get('/tacgia/search', [TacGiaController::class, 'search']);
Route::get('/nhacungcap/search', [NhaCungCapController::class, 'search']);
Route::get('/donhang/search', [DonHangController::class, 'searchOrder']);

// Webhook SePay
Route::post('/webhook/sepay', [DonHangController::class, 'handleSePayWebhook']);

// Protected Routes (Cần đăng nhập)
Route::middleware('auth:sanctum')->group(function () {
    // Admin & Dashboard
    Route::get('/nguoidung', [AdminController::class, 'index']);
    Route::get('/admin/revenue-stats', [AdminController::class, 'getRevenueStats']);

    // Nhân viên POS
    Route::post('/adminStoreOrder', [DonHangController::class, 'adminStoreOrder']);

    // Người dùng
    Route::get('/nguoidung/search', [KhachHangController::class, 'findByPhone']);
    Route::get('/nguoidung/{id}', [KhachHangController::class, 'show']);
    Route::put('/nguoidung/{id}', [KhachHangController::class, 'update']);
    Route::delete('/nguoidung/{id}', [KhachHangController::class, 'destroy']);

    // Giỏ hàng
    Route::get('/giohang', [GioHangController::class, 'index']);
    Route::post('/giohang', [GioHangController::class, 'store']);
    Route::put('/giohang/{id}', [GioHangController::class, 'update']);
    Route::delete('/giohang/{id}', [GioHangController::class, 'destroy']);

    // Loại người dùng
    Route::get('/loainguoidung', [LoaiNguoiDungController::class, 'index']);

    // Quản lý sách
    Route::post('/sach', [SachController::class, 'store']);
    Route::post('/sach/{id}', [SachController::class, 'update']);
    Route::delete('/sach/{id}', [SachController::class, 'destroy']);

    // Quản lý loại sách
    Route::post('/loaisach', [LoaiSachController::class, 'store']);
    Route::put('/loaisach/{id}', [LoaiSachController::class, 'update']);
    Route::delete('/loaisach/{id}', [LoaiSachController::class, 'destroy']);

    // Quản lý nhân viên
    Route::get('/nhanvien', [NhanVienController::class, 'index']);
    Route::post('/nhanvien', [NhanVienController::class, 'store']);
    Route::get('/nhanvien/{id}', [NhanVienController::class, 'show']);
    Route::put('/nhanvien/{id}', [NhanVienController::class, 'update']);
    Route::delete('/nhanvien/{id}', [NhanVienController::class, 'destroy']);

    // Quản lý phiếu nhập
    Route::get('/phieunhap', [PhieuNhapController::class, 'index']);
    Route::post('/phieunhap', [PhieuNhapController::class, 'store']);
    Route::get('/phieunhap/{id}', [PhieuNhapController::class, 'show']);
    Route::put('/phieunhap/{id}', [PhieuNhapController::class, 'update']);
    Route::delete('/phieunhap/{id}', [PhieuNhapController::class, 'destroy']);

    // Quản lý phiếu xuất
    Route::get('/phieuxuat', [PhieuXuatController::class, 'index']);
    Route::post('/phieuxuat', [PhieuXuatController::class, 'store']);
    Route::get('/phieuxuat/{id}', [PhieuXuatController::class, 'show']);
    Route::put('/phieuxuat/{id}', [PhieuXuatController::class, 'update']);
    Route::delete('/phieuxuat/{id}', [PhieuXuatController::class, 'destroy']);

    // Đơn hàng
    Route::get('/donhang', [DonHangController::class, 'index']);
    Route::post('/checkout', [DonHangController::class, 'checkout']);
    Route::get('/donhang/{id}', [DonHangController::class, 'show']);
    Route::delete('/donhang/{id}', [DonHangController::class, 'huydon']);
    Route::patch('/donhang/{id}', [DonHangController::class, 'updateStatus']);
    Route::get('/donhang/status-trans/{tempSessionId}', [DonHangController::class, 'checkPaymentStatus']);
    Route::post('/donhang/cancel-expired/{id}', [DonHangController::class, 'cancelExpiredOrder']);
    Route::post('/donhang/initTrans', [DonHangController::class, 'initTrans']);

    // Tác giả
    Route::get('/tacgia', [TacGiaController::class, 'index']);
    Route::post('/tacgia', [TacGiaController::class, 'store']);
    Route::get('/tacgia/{id}', [TacGiaController::class, 'show']);
    Route::put('/tacgia/{id}', [TacGiaController::class, 'update']);
    Route::delete('/tacgia/{id}', [TacGiaController::class, 'destroy']);

    // Nhà cung cấp
    Route::get('/nhacungcap', [NhaCungCapController::class, 'index']);
    Route::post('/nhacungcap', [NhaCungCapController::class, 'store']);
    Route::get('/nhacungcap/{id}', [NhaCungCapController::class, 'show']);
    Route::put('/nhacungcap/{id}', [NhaCungCapController::class, 'update']);
    Route::delete('/nhacungcap/{id}', [NhaCungCapController::class, 'destroy']);

    // Quản lý chiến dịch
    Route::get('/chiendich', [ChienDichController::class, 'index']);
    Route::post('/chiendich', [ChienDichController::class, 'store']);
    Route::get('/chiendich/{id}', [ChienDichController::class, 'show']);
    Route::put('/chiendich/{id}', [ChienDichController::class, 'update']);
    Route::delete('/chiendich/{id}', [ChienDichController::class, 'destroy']);
    Route::put('/chiendich/{id}/status', [ChienDichController::class, 'updateStatus']);

    // Quản lý mã giảm giá
    Route::get('/magiamgia/available', [MaGiamGiaController::class, 'getAvailableCoupons']);
    Route::get('/magiamgia/check/{code}', [MaGiamGiaController::class, 'checkCoupon']);
    Route::get('/magiamgia', [MaGiamGiaController::class, 'index']);
    Route::post('/magiamgia', [MaGiamGiaController::class, 'store']);
    Route::get('/magiamgia/{id}', [MaGiamGiaController::class, 'show']);
    Route::put('/magiamgia/{id}', [MaGiamGiaController::class, 'update']);
    Route::delete('/magiamgia/{id}', [MaGiamGiaController::class, 'destroy']);

    // Chi tiết giỏ hàng
    Route::post('/chitietgiohang/them', [GioHang_ItemController::class, 'themVaoGio']);
    Route::put('/chitietgiohang/{sach}', [GioHang_ItemController::class, 'capNhatSoLuong']);
    Route::delete('/chitietgiohang/{sach}', [GioHang_ItemController::class, 'xoaChiTiet']);
});
