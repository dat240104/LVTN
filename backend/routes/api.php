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

Route::post('/login',[AuthController::class,'login']); //v
Route::post('/register',[AuthController::class,'register']);//v
Route::post('/registerNhanVien', [AuthController::class, 'registerNhanVien']);//v
Route::get('/sach/filter', [SachController::class, 'filter']);//v
Route::get('/sach/search', [SachController::class, 'search']);//v
Route::get('/sach/suggest', [SachController::class, 'suggest']);
Route::get('/sach', [SachController::class, 'index']);//v
Route::get('/sach/{id}', [SachController::class, 'show']);//v
Route::get('/ton-kho', [SachController::class, 'tonKho']);

Route::get('/loaisach', [LoaiSachController::class, 'index']);//v
Route::get('/loaisach/{id}', [LoaiSachController::class, 'show']);//v

route::post('/themloainguoidung', [LoaiNguoiDungController::class, 'store']);//v
route::get('/chitietloainguoidung/{id}', [LoaiNguoiDungController::class, 'show']);
route::put('/sualoainguoidung/{id}', [LoaiNguoiDungController::class, 'update']);//v
route::delete('/xoaloainguoidung/{id}', [LoaiNguoiDungController::class, 'destroy']);//v
Route::post('/adminStoreOrder', [DonhangController::class, 'adminStoreOrder']);
route::post('/themphuongthuc', [PhuongThucThanhToanController::class, 'store']);//v
Route::get('/tacgia/search', [TacGiaController::class, 'search']);
Route::get('/nhacungcap/search', [NhaCungCapController::class, 'search']);
Route::get('/donhang/search', [DonHangController::class, 'searchOrder']);

 //sepay
Route::post('/webhook/sepay', [DonHangController::class, 'handleSePayWebhook']);

Route::middleware('auth:sanctum')->group(function () {
    //admin
    Route::get('/nguoidung', [AdminController::class, 'index']);//v
    Route::get('/admin/revenue-stats', [AdminController::class, 'getRevenueStats']);

    //nhanvien
    
    // người dùng
    Route::get('/nguoidung/search', [KhachHangController::class, 'findByPhone']);
    Route::get('/nguoidung/{id}', [KhachHangController::class, 'show']);//v
    Route::put('/nguoidung/{id}', [KhachHangController::class, 'update']);
    Route::delete('/nguoidung/{id}', [KhachHangController::class, 'destroy']);
    // giỏ hàng
    Route::get('/giohang', [GioHangController::class, 'index']);//v
    Route::post('/giohang', [GioHangController::class, 'store']);//v
    Route::put('/giohang/{id}', [GioHangController::class, 'update']);//v
    Route::delete('/giohang/{id}', [GioHangController::class, 'destroy']);//v

    //loainguoidung
    route::get('/loainguoidung', [LoaiNguoiDungController::class, 'index']);//v

    // quản lý sách
    Route::post('/sach', [SachController::class, 'store']);//v
    Route::post('/sach/{id}', [SachController::class, 'update']);//v
    Route::delete('/sach/{id}', [SachController::class, 'destroy']);//v

    // quản lý loại sách
    Route::post('/loaisach', [LoaiSachController::class, 'store']);//v
    Route::put('/loaisach/{id}', [LoaiSachController::class, 'update']);//v
    Route::delete('/loaisach/{id}', [LoaiSachController::class, 'destroy']);//v

    // quản lý nhân viên
    Route::get('/nhanvien', [NhanVienController::class, 'index']);
    Route::post('/nhanvien', [NhanVienController::class, 'store']);
    Route::get('/nhanvien/{id}', [NhanVienController::class, 'show']);
    Route::put('/nhanvien/{id}', [NhanVienController::class, 'update']);
    Route::delete('/nhanvien/{id}', [NhanVienController::class, 'destroy']);

    // quản lý phiếu nhập
    Route::get('/phieunhap', [PhieuNhapController::class, 'index']);
    Route::post('/phieunhap', [PhieuNhapController::class, 'store']);
    Route::get('/phieunhap/{id}', [PhieuNhapController::class, 'show']);
    Route::put('/phieunhap/{id}', [PhieuNhapController::class, 'update']);
    Route::delete('/phieunhap/{id}', [PhieuNhapController::class, 'destroy']);

    // quản lý phiếu xuất
    Route::get('/phieuxuat', [PhieuXuatController::class, 'index']);
    Route::post('/phieuxuat', [PhieuXuatController::class, 'store']);
    Route::get('/phieuxuat/{id}', [PhieuXuatController::class, 'show']);
    Route::put('/phieuxuat/{id}', [PhieuXuatController::class, 'update']);
    Route::delete('/phieuxuat/{id}', [PhieuXuatController::class, 'destroy']);

    // đơn hàng
    Route::get('donhang', [DonhangController::class, 'index']);
    Route::post('/checkout', [DonhangController::class, 'checkout']);
    Route::get('/donhang/{id}', [DonhangController::class, 'show']);
    Route::delete('/donhang/{id}', [DonhangController::class, 'huydon']);
    Route::patch('/donhang/{id}', [DonhangController::class, 'updateStatus']);
    Route::get('/donhang/status-trans/{tempSessionId}', [DonHangController::class, 'checkPaymentStatus']);
    Route::delete('/donhang/cancel-expired/{id}', [DonHangController::class, 'cancelExpiredOrder']);
    Route::post('/donhang/initTrans',[DonHangController::class,'initTrans']);
    // tac gia
    Route::get('/tacgia', [TacGiaController::class, 'index']);
    Route::post('/tacgia', [TacGiaController::class, 'store']);
    Route::get('/tacgia/{id}', [TacGiaController::class, 'show']);
    Route::put('/tacgia/{id}', [TacGiaController::class, 'update']);
    Route::delete('/tacgia/{id}', [TacGiaController::class, 'destroy']);
    // nha cung cap
    Route::get('/nhacungcap', [NhaCungCapController::class, 'index']);
    Route::post('/nhacungcap', [NhaCungCapController::class, 'store']);
    Route::get('/nhacungcap/{id}', [NhaCungCapController::class, 'show']);
    Route::put('/nhacungcap/{id}', [NhaCungCapController::class, 'update']);
    Route::delete('/nhacungcap/{id}', [NhaCungCapController::class, 'destroy']);
    // quản lý chiến dịch
    Route::get('/chiendich', [ChienDichController::class, 'index']);
    Route::post('/chiendich', [ChienDichController::class, 'store']);
    Route::get('/chiendich/{id}', [ChienDichController::class, 'show']);
    Route::put('/chiendich/{id}', [ChienDichController::class, 'update']);
    Route::delete('/chiendich/{id}', [ChienDichController::class, 'destroy']);
    Route::put('/chiendich/{id}/status', [ChienDichController::class, 'updateStatus']);
    // quản lý mã giảm giá
    Route::get('/magiamgia/available',[MaGiamGiaController::class, 'getAvailableCoupons']);
    Route::get('/magiamgia/check/{code}',[MaGiamGiaController::class,'checkCoupon']);
    Route::get('/magiamgia', [MaGiamGiaController::class, 'index']);
    Route::post('/magiamgia', [MaGiamGiaController::class,  'store']);
    Route::get('/magiamgia/{id}', [MaGiamGiaController::class, 'show']);
    Route::put('/magiamgia/{id}', [MaGiamGiaController::class, 'update']);
    Route::delete('/magiamgia/{id}', [MaGiamGiaController::class, 'destroy']);
    //chi tiết giỏ hàng
    Route::post('/chitietgiohang/them', [GioHang_ItemController::class, 'themVaoGio']);//v
    Route::put('/chitietgiohang/{sach}', [GioHang_ItemController::class, 'capNhatSoLuong']);//v
    Route::delete('/chitietgiohang/{sach}', [GioHang_ItemController::class, 'xoaChiTiet']);//v
    //gemini 
    Route::get('/recommend', [RecommendationController::class, 'recommend']);
});






