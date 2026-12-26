<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\DonHang;
use App\Models\DonHangItem;
use App\Models\GioHang;
use App\Models\GioHangItem;
use App\Models\KhachHang;
use App\Models\MaGiamGia;
use App\Models\Sach;
use App\Models\ThanhToan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class DonHangController extends Controller
{
    // 1. HÀM THÊM VÀO GIỎ HÀNG (addToCart)
    public function addToCart(Request $request)
    {
        $request->validate([
            'sach_id'  => 'required|exists:sach,sach_id',
            'so_luong' => 'nullable|integer|min:1'
        ]);

        $user = $request->user();
        $khachHang = KhachHang::where('tai_khoan_id', $user->tai_khoan_id)->first();
        if (!$khachHang) {
            return response()->json(['message' => 'Không tìm thấy thông tin khách hàng'], 404);
        }

        $gioHang = GioHang::firstOrCreate(['khach_hang_id' => $khachHang->khach_hang_id]);

        // Lấy đúng số lượng người dùng bấm (nếu không truyền thì mặc định là 1)
        $soLuongThem = (int) $request->input('so_luong', 1);

        $cartItem = GioHangItem::where('gio_hang', $gioHang->gio_hang_id)
            ->where('sach', $request->sach_id)
            ->first();

        if ($cartItem) {
            // Đã có trong giỏ -> Cộng dồn số lượng thực tế
            $cartItem->so_luong += $soLuongThem;
            $cartItem->save();
        } else {
            // Chưa có -> Lưu đúng số lượng được truyền lên
            $cartItem = GioHangItem::create([
                'gio_hang' => $gioHang->gio_hang_id,
                'sach'     => $request->sach_id,
                'so_luong' => $soLuongThem
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Đã thêm vào giỏ hàng',
            'data'    => $cartItem
        ]);
    }

    // 2. HÀM CẬP NHẬT SỐ LƯỢNG KHI BẤM NÚT TĂNG/GIẢM TRÊN GIAO DIỆN GIỎ HÀNG
    public function updateQuantity(Request $request, $id)
    {
        $request->validate([
            'so_luong' => 'required|integer|min:1'
        ]);

        $cartItem = GioHangItem::findOrFail($id);
        $cartItem->so_luong = (int) $request->so_luong;
        $cartItem->save();

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật số lượng thành công',
            'data'    => $cartItem
        ]);
    }
    public function checkout(Request $request)
    {
        $user = $request->user();
        $request->validate([
            'ho_ten' => 'required|string|max:255',
            'so_dien_thoai' => 'required|string|max:10',
            'dia_chi' => 'required|string',
            'phuong_thuc_thanh_toan' => 'required|in:COD,TRANS',
        ]);

        // 1. LẤY HOẶC TẠO KHACH_HANG
        $taiKhoanId = $user->tai_khoan_id ?? $user->id;
        $khachHang = KhachHang::where('tai_khoan_id', $taiKhoanId)->first();

        if (!$khachHang) {
            $khachHang = KhachHang::create([
                'tai_khoan_id' => $taiKhoanId,
                'ho_ten'       => $request->ho_ten,
                'so_dien_thoai'=> $request->so_dien_thoai,
                'dia_chi'      => $request->dia_chi
            ]);
        }

        $khachHangId = $khachHang->khach_hang_id;

        // 2. LẤY GIỎ HÀNG VÀ TRUY VẤN TRỰC TIẾP GIOHANGITEM
        $cart = GioHang::where('khach_hang_id', $khachHangId)->first();

        if (!$cart) {
            return response()->json(['success' => false, 'message' => 'Giỏ hàng của bạn đang trống'], 400);
        }

        $cartItems = GioHangItem::with(['Sach.chienDich.maGiamGias'])
            ->where('gio_hang', $cart->gio_hang_id)
            ->get();

        if ($cartItems->isEmpty()) {
            return response()->json(['success' => false, 'message' => 'Giỏ hàng của bạn đang trống'], 400);
        }

        $getGiaSauGiam = function ($sach) {
            $gia = (float) $sach->gia;
            $chienDich = $sach->chienDich;
            if ($chienDich && (int) $chienDich->trang_thai === 1) {
                $maGiam = $chienDich->maGiamGias ? $chienDich->maGiamGias->first() : null;
                $phanTramGiam = (float) (
                    $maGiam->phan_tram_giam
                    ?? $maGiam->pivot->phan_tram_giam
                    ?? $chienDich->phan_tram_giam
                    ?? $sach->phan_tram_sale
                    ?? 0
                );
                if ($phanTramGiam > 0) {
                    $gia = $gia - ($gia * $phanTramGiam / 100);
                }
            }
            return $gia;
        };

        $tongtien = 0;
        $thanhtien = 0;
        foreach ($cartItems as $item) {
            if (!$item->Sach) {
                continue;
            }
            $sach = $item->Sach;
            $giaGoc = (float) $sach->gia;
            $giaSale = $getGiaSauGiam($sach);
            $tongtien += $giaGoc * $item->so_luong;
            $thanhtien += $giaSale * $item->so_luong;
        }

        $sotiengiam = 0;
        $maGiamGiaId = $request->input('ma_giam_gia') ?? $request->input('ma_id');
        $coupon = null;
        if ($maGiamGiaId) {
            $coupon = MaGiamGia::find($maGiamGiaId);
            if ($coupon && $coupon->so_luong_con_lai > 0) {
                $sotiengiam = ($thanhtien * (float)$coupon->phan_tram_giam) / 100;
            }
        }

        $tongTienGiamTatCa = ($tongtien - $thanhtien) + $sotiengiam;
        $tongTienThanhToan = max(0, $tongtien - $tongTienGiamTatCa);

        DB::beginTransaction();
        try {
            $donHang = DonHang::create([
                'khach_hang'             => $khachHangId,
                'gio_hang'               => $cart->gio_hang_id,
                'ten_nguoi_nhan'         => $request->ho_ten,
                'sdt_nguoi_nhan'         => $request->so_dien_thoai,
                'dia_chi_giao_hang'      => $request->dia_chi,
                'ghi_chu'                => $request->input('ghi_chu', ''),
                'tong_tien'              => $tongtien,
                'thanh_tien'             => $tongTienThanhToan,
                'so_tien_giam'           => $tongTienGiamTatCa,
                'trang_thai'             => $request->phuong_thuc_thanh_toan === 'TRANS' ? 'CHỜ_THANH_TOÁN' : 'CHỜ_XÁC_NHẬN',
                'phuong_thuc_thanh_toan' => $request->phuong_thuc_thanh_toan,
                'ma_giam_gia_id'         => $maGiamGiaId,
                'so_luong_sach'          => $cartItems->sum('so_luong'),
            ]);

            ThanhToan::create([
                'don_hang'       => $donHang->don_hang_id,
                'phuong_thuc_id' => $request->phuong_thuc_thanh_toan === 'TRANS' ? 2 : 1,
                'so_tien'        => $tongTienThanhToan,
                'trang_thai'     => 0,
                'noi_dung_ck'    => 'DH' . $donHang->don_hang_id,
                'ngay_tao'       => now(),
            ]);

            foreach ($cartItems as $item) {
                if (!$item->Sach) {
                    throw new \Exception("Sản phẩm trong giỏ hàng không tồn tại.");
                }

                $sachId = $item->sach_id ?? $item->sach;

                $sach = Sach::where('sach_id', $sachId)->lockForUpdate()->first();
                if (!$sach || $sach->so_luong_ton < $item->so_luong) {
                    $tenSach = $sach ? $sach->ten_sach : 'Sản phẩm';
                    throw new \Exception("Sách '{$tenSach}' không đủ số lượng trong kho.");
                }

                $sach->decrement('so_luong_ton', $item->so_luong);

                DonHangItem::create([
                    'don_hang'   => $donHang->don_hang_id,
                    'sach'       => $sachId,
                    'so_luong'   => $item->so_luong,
                    'don_gia'    => $sach->gia,
                    'thanh_tien' => $getGiaSauGiam($sach) * $item->so_luong,
                ]);
            }

            if ($maGiamGiaId && $coupon) {
                $coupon->decrement('so_luong_con_lai');
            }

            if ($request->phuong_thuc_thanh_toan === 'COD') {
                $cartItemIds = $cartItems->pluck('gio_hang_item_id');
                GioHangItem::whereIn('gio_hang_item_id', $cartItemIds)->delete();
            }

            DB::commit();

            return response()->json([
                'success'      => true,
                'message'      => 'Đặt hàng thành công',
                'don_hang_id'  => $donHang->don_hang_id,
                'tong_tien'    => $tongtien,
                'thanh_tien'   => $tongTienThanhToan,
                'so_tien_giam' => $tongTienGiamTatCa
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('=== [DEBUG CHECKOUT LỖI] ===', ['message' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => $e->getMessage()], 400);
        }
    }

    public function adminStoreOrder(Request $request)
    {
        $request->validate([
            'ho_ten'                 => 'required|string|max:255',
            'so_dien_thoai'          => 'required|string|max:20',
            'dia_chi'                => 'required|string',
            'phuong_thuc_thanh_toan' => 'required|in:COD,TRANS',
            'items'                  => 'required|array|min:1',
            'items.*.sach_id'        => 'required|exists:sach,sach_id',
            'items.*.so_luong'       => 'required|integer|min:1',
        ]);

        DB::beginTransaction();
        try {
            $taiKhoanId = $request->input('tai_khoan_id');

            $khachHang = null;
            if ($taiKhoanId) {
                $khachHang = KhachHang::where('tai_khoan_id', $taiKhoanId)
                    ->orWhere('khach_hang_id', $taiKhoanId)
                    ->first();
            }

            if (!$khachHang) {
                $khachHang = KhachHang::where('so_dien_thoai', $request->so_dien_thoai)->first();
            }

            if (!$khachHang) {
                $khachHang = KhachHang::create([
                    'tai_khoan_id'  => $taiKhoanId ?: null,
                    'ho_ten'        => $request->ho_ten,
                    'so_dien_thoai' => $request->so_dien_thoai,
                    'dia_chi'       => $request->dia_chi
                ]);
            }

            $gioHang = GioHang::where('khach_hang_id', $khachHang->khach_hang_id)->first();
            if (!$gioHang) {
                $gioHang = GioHang::create([
                    'khach_hang_id' => $khachHang->khach_hang_id
                ]);
            }

            $tongTienGoc = 0;
            $tongTienThanhToan = 0;
            $tongSoTienGiam = 0;
            $tongSoLuong = 0;
            $chiTietDonHang = [];

            foreach ($request->items as $item) {
                $sach = Sach::with(['chienDich.maGiamGias'])->find($item['sach_id']);
                if (!$sach) {
                    throw new \Exception("Sách ID {$item['sach_id']} không tồn tại.");
                }
                if ($sach->so_luong_ton < $item['so_luong']) {
                    throw new \Exception("Sách '{$sach->ten_sach}' không đủ số lượng trong kho.");
                }

                $phanTramSale = 0;
                if ($sach->chienDich && (int)$sach->chienDich->trang_thai === 1 && $sach->chienDich->maGiamGias) {
                    $maGiam = $sach->chienDich->maGiamGias->first();
                    if ($maGiam) {
                        $phanTramSale = (float) $maGiam->phan_tram_giam;
                    }
                }

                $giaGoc = (float) $sach->gia;
                $donGiaBan = $phanTramSale > 0 ? $giaGoc * (1 - $phanTramSale / 100) : $giaGoc;
                $thanhTienItem = $item['so_luong'] * $donGiaBan;

                $tongTienGoc += ($giaGoc * $item['so_luong']);
                $tongTienThanhToan += $thanhTienItem;
                $tongSoTienGiam += (($giaGoc - $donGiaBan) * $item['so_luong']);
                $tongSoLuong += $item['so_luong'];

                $chiTietDonHang[] = [
                    'sach'       => $sach->sach_id,
                    'so_luong'   => $item['so_luong'],
                    'don_gia'    => $donGiaBan,
                    'thanh_tien' => $thanhTienItem,
                ];

                $sach->decrement('so_luong_ton', $item['so_luong']);
            }

            $donHang = DonHang::create([
                'ngay_tao'               => now(),
                'khach_hang'             => $khachHang->khach_hang_id,
                'gio_hang'               => $gioHang->gio_hang_id,
                'ten_nguoi_nhan'         => $request->ho_ten,
                'sdt_nguoi_nhan'         => $request->so_dien_thoai,
                'dia_chi_giao_hang'      => $request->dia_chi,
                'ghi_chu'                => $request->input('ghi_chu', 'Admin tạo đơn tại quầy'),
                'tong_tien'              => $tongTienGoc,
                'so_tien_giam'           => $tongSoTienGiam,
                'thanh_tien'             => $tongTienThanhToan,
                'so_luong_sach'          => $tongSoLuong,
                'trang_thai'             => 'ĐÃ_GIAO_HÀNG',
                'phuong_thuc_thanh_toan' => $request->phuong_thuc_thanh_toan,
            ]);

            ThanhToan::create([
                'don_hang'       => $donHang->don_hang_id,
                'phuong_thuc_id' => $request->phuong_thuc_thanh_toan === 'COD' ? 1 : 2,
                'so_tien'        => $tongTienThanhToan,
                'trang_thai'     => 1,
                'noi_dung_ck'    => "DH" . $donHang->don_hang_id,
                'ngay_tao'       => now(),
            ]);

            foreach ($chiTietDonHang as $chiTiet) {
                $chiTiet['don_hang'] = $donHang->don_hang_id;
                DonHangItem::create($chiTiet);
            }

            DB::commit();

            return response()->json([
                'success'     => true,
                'message'     => 'Tạo đơn hàng thành công!',
                'don_hang_id' => $donHang->don_hang_id
            ]);

        } catch (\Throwable $e) {
            DB::rollBack();
            Log::error('LỖI ADMIN STORE ORDER: ' . $e->getMessage() . ' tại dòng ' . $e->getLine());
            return response()->json([
                'success' => false,
                'message' => 'Lỗi tạo đơn: ' . $e->getMessage()
            ], 500);
        }
    }

    public function handleSePayWebhook(Request $request)
    {
        try {
            $data = $request->all();
            $content = $data['content'] ?? '';
            $transferAmount = $data['transferAmount'] ?? 0;

            $isMatched = preg_match('/(DH\d{1,30})/i', $content, $matches);
            if (!$isMatched) {
                return response()->json(['success' => false, 'message' => 'Không tìm thấy mã DH'], 200);
            }
            $tempSessionId = preg_replace('/[^0-9]/', '', $matches[1]);
            $order = DonHang::where('don_hang_id', $tempSessionId)
                            ->where('trang_thai', 'CHỜ_THANH_TOÁN')
                            ->first();
            if (!$order) {
                return response()->json(['success' => false, 'message' => $tempSessionId], 200);
            }
            if (floatval($transferAmount) < floatval($order->thanh_tien)) {
                return response()->json(['success' => false, 'message' => 'Số tiền nhỏ hơn số tiền cần thanh toán'], 200);
            }
            DB::beginTransaction();
            // TỰ ĐỘNG CHUYỂN THẲNG SANG ĐANG_GIAO_HÀNG KHI QUÉT TIỀN THÀNH CÔNG
            $order->update(['trang_thai' => 'ĐANG_GIAO_HÀNG']);
            $cart = GioHang::where('khach_hang_id', $order->khach_hang)->first();
            if ($cart) {
                GioHangItem::where('gio_hang', $cart->gio_hang_id)->delete();
            }
            ThanhToan::updateOrCreate(
                ['don_hang' => $order->don_hang_id],
                [
                    'phuong_thuc_id' => 2,
                    'so_tien' => $order->thanh_tien,
                    'trang_thai' => 1,
                    'thoi_han_thanh_toan' => null,
                    'noi_dung_ck' => $content,
                    'ngay_tao' => now(),
                ]
            );
            DB::commit();
            return response()->json(['success' => true, 'message' => 'Xử lý webhook thành công']);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'error_message' => $e->getMessage()], 200);
        }
    }

    public function checkStatusTrans($sessionId)
    {
        $order = DonHang::where('temp_session_id', $sessionId)->first();

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Không tìm thấy đơn hàng'], 404);
        }

        return response()->json([
            'success' => true,
            'trang_thai' => $order->trang_thai,
            'don_hang_id' => $order->don_hang_id
        ]);
    }

    public function cancelExpiredOrder($id)
    {
        DB::beginTransaction();
        try {
            $cleanId = preg_replace('/[^0-9]/', '', $id);
            $order = DonHang::where('don_hang_id', $cleanId)
                ->whereIn('trang_thai', ['CHỜ_THANH_TOÁN', 'CHỜ_XÁC_NHẬN'])
                ->lockForUpdate()
                ->first();
            if ($order) {
                $chiTiets = DonHangItem::where('don_hang', $order->don_hang_id)->get();
                foreach ($chiTiets as $item) {
                    Sach::where('sach_id', $item->sach)->increment('so_luong_ton', $item->so_luong);
                }
                if ($order->ma_giam_gia_id) {
                    MaGiamGia::where('ma_id', $order->ma_giam_gia_id)
                        ->orWhere('ma_giam_gia_id', $order->ma_giam_gia_id)
                        ->increment('so_luong_con_lai');
                }
                $order->update(['trang_thai' => 'ĐÃ_HỦY']);
                ThanhToan::where('don_hang', $order->don_hang_id)
                    ->where('trang_thai', 0)
                    ->update(['trang_thai' => 2]);
                DB::commit();
                return response()->json(['success' => true, 'message' => 'Đã hủy đơn hàng thành công.']);
            }
            DB::rollBack();
            return response()->json(['success' => false, 'message' => 'Đơn hàng không tồn tại hoặc đã xử lý.'], 400);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'message' => 'Lỗi server khi hủy đơn: ' . $e->getMessage()], 500);
        }
    }

    public function index(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Chưa xác thực'], 401);
        }
        $user->load('loaiNguoiDung');

        if ($user->loaiNguoiDung && $user->loaiNguoiDung->ten === 'Admin') {
            // Nạp sẵn quan hệ chitiet và Sach để Frontend tính toán trực tiếp
            $donhangs = DonHang::with(['khachHang', 'chitiet.Sach'])->orderBy('ngay_tao', 'desc')->get();
        } else {
            $khachHang = KhachHang::where('tai_khoan_id', $user->tai_khoan_id)->first();
            if (!$khachHang) {
                return response()->json(['success' => false, 'message' => 'Không tìm thấy thông tin khách hàng'], 404);
            }
            $donhangs = DonHang::with(['khachHang', 'chitiet.Sach', 'thanhtoan.phuongThuc'])
                ->where('khach_hang', $khachHang->khach_hang_id)
                ->orderBy('ngay_tao', 'desc')
                ->get();
        }
        return response()->json(['success' => true, 'data' => $donhangs]);
    }
    public function show(Request $request, $id)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Chưa xác thực'], 401);
        }
        $user->load('loaiNguoiDung');
        $query = DonHang::with('khachHang','chitiet.Sach','thanhtoan.phuongThuc');

        if ($user->loaiNguoiDung && $user->loaiNguoiDung->ten === 'Admin') {
            $donhang = $query->find($id);
        } else {
            $khachHang = KhachHang::where('tai_khoan_id', $user->tai_khoan_id)->first();
            if (!$khachHang) {
                return response()->json(['success' => false, 'message' => 'Không tìm thấy thông tin khách hàng'], 404);
            }
            $donhang = $query->where('khach_hang', $khachHang->khach_hang_id)
                            ->where('don_hang_id', $id)
                            ->first();
        }

        if (!$donhang) {
            return response()->json(['success' => false, 'message' => 'Đơn hàng không tồn tại.'], 404);
        }

        return response()->json(['success' => true, 'data' => $donhang]);
    }

    public function huydon(Request $request, $id)
    {
        $taiKhoan = $request->user();
        $khachHang = KhachHang::where('tai_khoan_id', $taiKhoan->tai_khoan_id)->first();
        if (!$khachHang) {
            return response()->json(['message' => 'Không tìm thấy thông tin khách hàng'], 404);
        }
        $khachHangId = $khachHang->khach_hang_id;
        $donhang = DonHang::where('don_hang_id', $id)
                        ->where('khach_hang', $khachHangId)
                        ->whereIn('trang_thai', ['CHỜ_XÁC_NHẬN', 'CHỜ_THANH_TOÁN'])
                        ->first();
        if (!$donhang) {
            return response()->json(['message' => 'Đơn hàng không tồn tại hoặc không thể hủy'], 404);
        }
        DB::beginTransaction();
        try {
            $items = DonHangItem::where('don_hang', $donhang->don_hang_id)->get();
            foreach ($items as $item) {
                $sach = Sach::where('sach_id', $item->sach)->lockForUpdate()->first();
                if ($sach) {
                    $sach->increment('so_luong_ton', $item->so_luong);
                }
            }
            if ($donhang->ma_giam_gia) {
                MaGiamGia::where('ma_id', $donhang->ma_giam_gia)->increment('so_luong_con_lai');
            }
            $donhang->update(['trang_thai' => 'ĐÃ_HỦY']);
            DB::commit();
            return response()->json(['success' => true, 'message' => 'Đơn hàng đã được hủy thành công.']);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'message' => 'Quá trình hủy đơn thất bại: ' . $e->getMessage()], 500);
        }
    }

    public function updateStatus(Request $request, $id)
{
    $request->validate(['trang_thai' => 'required|string']);
    $donHang = DonHang::findOrFail($id);

    // 1. Hàm chuẩn hóa chuỗi để so sánh không lo lỗi viết hoa/thường, khoảng trắng hay dấu gạch dưới
    $normalize = function ($status) {
        $str = mb_strtoupper(trim($status), 'UTF-8');
        $str = str_replace(['CHỜ XÁC NHẬN', 'CHO XAC NHAN'], 'CHỜ_XÁC_NHẬN', $str);
        $str = str_replace(['ĐANG GIAO HÀNG', 'DANG GIAO HANG'], 'ĐANG_GIAO_HÀNG', $str);
        $str = str_replace(['ĐÃ GIAO HÀNG', 'DA GIAO HANG', 'ĐÃ HOÀN THÀNH', 'DA HOAN THANH'], 'ĐÃ_GIAO_HÀNG', $str);
        $str = str_replace(' ', '_', $str);
        return $str;
    };

    $currentStatus = $normalize($donHang->trang_thai ?? 'CHỜ_XÁC_NHẬN');
    $newStatus     = $normalize($request->trang_thai);

    // 2. Mở rộng ma trận chuyển trạng thái hợp lệ
    $allowedTransitions = [
        'CHỜ_THANH_TOÁN' => ['CHỜ_XÁC_NHẬN', 'ĐANG_GIAO_HÀNG', 'ĐÃ_GIAO_HÀNG', 'ĐÃ_HỦY'],
        'CHỜ_XÁC_NHẬN'   => ['ĐANG_GIAO_HÀNG', 'ĐÃ_GIAO_HÀNG', 'ĐÃ_HỦY'],
        'ĐANG_GIAO_HÀNG' => ['ĐÃ_GIAO_HÀNG', 'ĐÃ_HỦY'],
        'ĐÃ_GIAO_HÀNG'   => [],
        'ĐÃ_HỦY'         => [],
    ];

    if ($currentStatus === $newStatus) {
        return response()->json(['success' => true, 'message' => 'Đơn hàng đã ở trạng thái này rồi'], 200);
    }

    // Nếu là Admin thao tác, cho phép cập nhật trạng thái mới
    $donHang->trang_thai = $request->trang_thai;
    $donHang->save();

    return response()->json([
        'success' => true,
        'message' => 'Cập nhật trạng thái thành công',
        'data'    => $donHang
    ], 200);
}
    public function checkPaymentStatus($id)
    {
        $donHang = DonHang::with('thanhtoan')->find($id);
        if (!$donHang) {
            return response()->json(['success' => false, 'message' => 'Không tìm thấy đơn hàng'], 404);
        }

        $isPaid = ($donHang->thanhtoan && (int)$donHang->thanhtoan->trang_thai === 1) ||
                  in_array($donHang->trang_thai, ['CHỜ XÁC NHẬN', 'ĐANG_GIAO_HÀNG', 'ĐÃ_GIAO_HÀNG']);

        return response()->json([
            'success' => true,
            'is_paid' => $isPaid,
            'trang_thai_don_hang' => $donHang->trang_thai
        ]);
    }

    public function adminSearchSach(Request $request)
    {
        $keyword = $request->input('keyword', '');
        $sachs = Sach::where('ten_sach', 'like', '%' . $keyword . '%')
             ->orWhere('ma_sach', 'like', '%' . $keyword . '%')
             ->where('so_luong', '>', 0)
             ->limit(10)
             ->get();
        return response()->json(['success' => true, 'data' => $sachs]);
    }

    public function searchOrder(Request $request)
    {
        try {
            $keyword = trim($request->keyword);
            $orders = DonHang::where('don_hang_id', 'like', "%{$keyword}%")
                ->orWhere('sdt_nguoi_nhan', 'like', "%{$keyword}%")
                ->get();
            return response()->json(['success' => true, 'data' => $orders]);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage(), 'line' => $e->getLine()], 500);
        }
    }
}
