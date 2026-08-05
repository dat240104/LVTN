<?php

namespace App\Http\Controllers\API;
use App\Events\OrderCreatedEvent;
use App\Events\NewOrderCreated;
use App\Http\Controllers\API\Controller;
use App\Jobs\CheckAndUpdateOrderStatus;
use App\Models\DonHang;
use App\Models\DonHangItem;
use App\Models\GioHang;
use App\Models\GioHangItem;
use App\Models\KhachHang;
use App\Models\MaGiamGia;
use App\Models\PhuongThucThanhToan;
use App\Models\Sach;
use App\Models\TaiKhoan;
use App\Models\ThanhToan;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class DonHangController extends Controller
{
    public function checkout(Request $request)
    {   
        $user = $request->user();
        $request->validate([
            'ho_ten' => 'required|string|max:255',
            'so_dien_thoai' => 'required|string|max:10',
            'dia_chi' => 'required|string',
            'phuong_thuc_thanh_toan' => 'required|in:COD',
        ]);

        $khachHangId = $user->tai_khoan_id; 
        $cart = GioHang::with(['giohangitem.Sach.chienDich'])->where('khach_hang_id', $khachHangId)->first();
        
        if (!$cart || $cart->giohangitem->isEmpty()) {
            return response()->json(['success' => false, 'message' => 'Giỏ hàng của bạn đang trống'], 400);
        }
        $cartItems = $cart->giohangitem;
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

        // xử lý cho chiến dịch áp dụng từng sách 
        foreach ($cartItems as $item) {
            if (!$item->Sach) {
                continue;
            }
            $sach = $item->Sach;
            $giaGoc = $sach->gia;
            $giaSale = $getGiaSauGiam($sach); 
            $tongtien += $giaGoc * $item->so_luong;
            $thanhtien += $giaSale * $item->so_luong;
        }

        // xử lý cho mã áp dụng cho cả đơn hàng
        $sotiengiam = 0;
        $maGiamGiaId = $request->input('ma_id');
        $coupon = null;
        if ($maGiamGiaId) {
            $coupon = MaGiamGia::find($maGiamGiaId);
            if ($coupon && $coupon->so_luong_con_lai > 0) {
                $sotiengiam = ($thanhtien * $coupon->phan_tram_giam) / 100;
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
                'ghi_chu'                => $request->input('ghi_chu',''),
                'tong_tien'              => $tongtien,        
                'thanh_tien'             => $tongTienThanhToan,  
                'so_tien_giam'           => $tongTienGiamTatCa,   
                'trang_thai'             => 'CHỜ_XÁC_NHẬN', 
                'phuong_thuc_thanh_toan' => 'COD',
                'ma_giam_gia_id'         => $maGiamGiaId,
                'so_luong_sach'          => $cartItems->sum('so_luong'), 
            ]);

            ThanhToan::create([
                'don_hang'       => $donHang->don_hang_id,
                'phuong_thuc_id' => 1, 
                'so_tien'        => $tongTienThanhToan,
                'trang_thai'     => 0,
                'noi_dung_ck'    => 'COD '.$donHang->don_hang_id,
                'ngay_tao'       => now(),
            ]);

            foreach ($cartItems as $item) {
                if (!$item->Sach) {
                    throw new \Exception("Sản phẩm trong giỏ hàng không tồn tại.");
                }
                $sach = Sach::where('sach_id', $item->sach)->lockForUpdate()->first();
                if (!$sach || $sach->so_luong_ton < $item->so_luong) {
                    $tenSach = $sach ? $sach->ten_sach : 'Sản phẩm';
                    throw new \Exception("Sách '{$tenSach}' không đủ số lượng trong kho.");
                }
                $sach->decrement('so_luong_ton', $item->so_luong);
                DonHangItem::create([
                    'don_hang'   => $donHang->don_hang_id,
                    'sach'       => $item->sach,
                    'so_luong'   => $item->so_luong,
                    'don_gia'    => $giaGoc,
                    'thanh_tien' => $tongTienThanhToan,
                ]);
            }
            if ($maGiamGiaId && $coupon) {
                $coupon->decrement('so_luong_con_lai');
            }
            $cartItemIds = $cartItems->pluck('gio_hang_item_id');
            GioHangItem::whereIn('gio_hang_item_id', $cartItemIds)->delete();
            DB::commit();
            Log::info('=== [DEBUG CHECKOUT RESPONSE] ===', [
                'don_hang_id'           => $donHang->don_hang_id,
                'tong_tien_goc'          => $tongtien,
                'tong_tien_sau_sale'     => $thanhtien,
                'tien_giam_tu_coupon'    => $sotiengiam,
                'tong_tien_giam_tat_ca'  => $tongTienGiamTatCa,
                'tong_tien_thanh_toan'   => $tongTienThanhToan
            ]);

            return response()->json([
                'success'     => true,
                'message'     => 'Đặt hàng thành công',
                'don_hang_id' => $donHang->don_hang_id,
                'tong_tien'   => $tongtien,
                'thanh_tien'  => $tongTienThanhToan,
                'so_tien_giam' => $tongTienGiamTatCa
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('=== [DEBUG CHECKOUT LỖI] ===', [
                'message' => $e->getMessage()
            ]);
            return response()->json([
                'success' => false, 
                'message' => $e->getMessage()
            ], 400);
        }
    }
    public function initTrans(Request $request)
    {   
        $user = $request->user();
        $khachHangId = $user->tai_khoan_id;
        $cartItems = $request->input('items');
        if (!$cartItems || !is_array($cartItems)) {
            return response()->json([
                'success' => false,
                'message' => 'Danh sách sản phẩm (items) không được để trống hoặc sai định dạng.'
            ], 400);
        }
        $cart = GioHang::with('giohangitem')->where('khach_hang_id', $khachHangId)->first();
        $maGiamGiaId = $request->input('ma_giam_gia');
        $soTienGiam = $request->input('so_tien_giam', 0);
        $totalAmount = $request->input('total');
        DB::beginTransaction();
        try {
            foreach ($cartItems as $item) {
                $sachId = is_array($item['sach'] ?? null) ? ($item['sach']['sach_id'] ?? null) : ($item['sach_id'] ?? $item['sach'] ?? null);
                $muaSoLuong = (int) ($item['so_luong'] ?? 1);
                $sach = Sach::lockForUpdate()->where('sach_id', $sachId)->first(); 
                if (!$sach || $sach->so_luong_ton < $muaSoLuong) {
                    DB::rollBack();
                    return response()->json([
                        'success' => false,
                        'message' => 'Sản phẩm ' . ($sach->ten_sach ?? 'nào đó') . ' không đủ số lượng trong kho.'
                    ], 400);
                }
            }
            foreach ($cartItems as $item) {
                $sachId = is_array($item['sach'] ?? null) ? ($item['sach']['sach_id'] ?? null) : ($item['sach_id'] ?? $item['sach'] ?? null);
                $muaSoLuong = (int) ($item['so_luong'] ?? 1);

                Sach::where('sach_id', $sachId)->decrement('so_luong_ton', $muaSoLuong);
            }
            $order = DonHang::create([
                'trang_thai' => 'cho_thanh_toan',
                'tong_tien' => $totalAmount,
                'thanh_tien' => $totalAmount,
                'so_tien_giam' => $soTienGiam,
                'ngay_tao' => now(),
                'khach_hang' => $khachHangId,
                'gio_hang' => $cart?->gio_hang_id,  
                'ten_nguoi_nhan' => $request->input('ho_ten'),
                'sdt_nguoi_nhan' => $request->input('so_dien_thoai'),
                'dia_chi_giao_hang' => $request->input('dia_chi'),
                'ghi_chu' => $request->input('ghi_chu'),
                'ma_giam_gia_id' => $maGiamGiaId,  
                'phuong_thuc_thanh_toan' => 'ONLINE',
            ]);
            foreach ($cartItems as $item) {
                $sachId = is_array($item['sach'] ?? null) ? ($item['sach']['sach_id'] ?? null) : ($item['sach_id'] ?? $item['sach'] ?? null);
                $muaSoLuong = (int) ($item['so_luong'] ?? 1);
                $donGia = (float) ($item['gia'] ?? $item['don_gia'] ?? 0);
                DonHangItem::create([
                    'don_hang' => $order->don_hang_id, 
                    'sach' => $sachId,                  
                    'so_luong' => $muaSoLuong,
                    'don_gia' => $donGia,
                    'thanh_tien' => $muaSoLuong * $donGia
                ]);
            }
            if ($maGiamGiaId) {
                $coupon = MaGiamGia::find($maGiamGiaId);
                if ($coupon) {
                    $coupon->decrement('so_luong');
                }
            }
            if ($cart && $cart->giohangitem) {
                $cartItemIds = $cart->giohangitem->pluck('gio_hang_item_id');
                if ($cartItemIds->isNotEmpty()) {
                    GioHangItem::whereIn('gio_hang_item_id', $cartItemIds)->delete();
                }
            }
                $donhangid = $order->don_hang_id;
                $tempSessionId ='DH'.$donhangid;
            DB::commit();
            return response()->json([
                'success' => true,
                'temp_session_id' => $tempSessionId,
                'don_hang_id' => $order->don_hang_id,
                'so_tien' => $order->thanh_tien,
                'noi_dung_ck' => "{$tempSessionId}"
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false, 
                'message' => 'Lỗi khởi tạo giao dịch: ' . $e->getMessage()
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
            return response()->json([
                'success' => false, 
                'message' => 'Không tìm thấy cấu trúc mã DH trong nội dung: ' . $content
            ], 200);
        }
        $tempSessionId = preg_replace('/[^0-9]/', '', $matches[1]);
        // Tìm đơn hàng tạm đang chờ thanh toán
        $order = DonHang::where('don_hang_id', $tempSessionId)
                        ->where('trang_thai',0)
                        ->first();

        if (!$order) {
            return response()->json([
                'success' => false, 
                'message' => $tempSessionId
            ], 200);
        }

        if (floatval($transferAmount) < floatval($order->thanh_tien)) {
            return response()->json([
                'success' => false, 
                'message' => 'Số tiền chuyển (' . $transferAmount . ') nhỏ hơn số tiền cần thanh toán (' . $order->thanh_tien . ')'
            ], 200);
        }

        DB::beginTransaction();
        
        // 1. Thử cập nhật đơn hàng
        try {
            $order->update([
                'trang_thai' => 'CHỜ XÁC NHẬN'
            ]);
        } catch (\Exception $exUpdate) {
            throw new \Exception('Lỗi ở bảng DonHang (Cột trạng thái hoặc dữ liệu): ' . $exUpdate->getMessage());
        }

        // 2. Thử cập nhật hoặc tạo bảng thanh toán
        try {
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
        } catch (\Exception $exThanhToan) {
            throw new \Exception('Lỗi ở bảng ThanhToan (Kiểm tra tên cột don_hang, phuong_thuc_id...): ' . $exThanhToan->getMessage());
        }

        DB::commit();
        return response()->json(['success' => true, 'message' => 'Xử lý webhook thành công']);

    } catch (\Exception $e) {
        DB::rollBack();
        // Trả về chi tiết lỗi kèm dòng code để dễ dàng bắt bệnh
        return response()->json([
            'success' => false, 
            'error_message' => $e->getMessage(),
            'at_line' => $e->getLine()
        ], 200); // Đặt là 200 để SePay hiển thị rõ chữ ở phần Response thay vì ẩn đi lỗi 500
    }
}
    
    public function checkStatusTrans($sessionId)
    {
        $order = DonHang::where('temp_session_id', $sessionId)->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Không tìm thấy đơn hàng'
            ], 404);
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
            $order = DonHang::where(function($query) use ($id) {
                    $query->where('don_hang_id', $id)
                        ->orWhere('temp_session_id', $id);
                })
                ->where('trang_thai', 'cho_thanh_toan') 
                ->first();

            if ($order) {
                // 1. Lấy chi tiết đơn hàng để hoàn kho
                $chiTiets = DonHangItem::where('don_hang', $order->don_hang_id)->get();
                foreach ($chiTiets as $item) {
                    // Sửa thành 'so_luong_ton' cho khớp với cột tồn kho trong bảng sach
                    Sach::where('sach_id', $item->sach)->increment('so_luong_ton', $item->so_luong);
                }

                // 2. Hoàn lại số lượng mã giảm giá nếu đơn hàng có dùng mã
                if ($order->ma_giam_gia_id) {
                    MaGiamGia::where('ma_giam_gia_id', $order->ma_giam_gia_id)->increment('so_luong');
                }

                // 3. Cập nhật trạng thái đơn hàng thành 'ĐÃ_HỦY' (không xóa bản ghi đơn hàng và chi tiết)
                $order->update([
                    'trang_thai' => 'ĐÃ_HỦY'
                ]);

                DB::commit();
                return response()->json([
                    'success' => true, 
                    'message' => 'Đã hủy đơn hàng, hoàn kho và hoàn mã giảm giá thành công do quá thời gian.'
                ]);
            }

            DB::rollBack();
            return response()->json([
                'success' => false, 
                'message' => 'Đơn hàng không tồn tại hoặc đã được thanh toán trước đó.'
            ], 400);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false, 
                'message' => 'Lỗi server khi hủy đơn: ' . $e->getMessage()
            ], 500);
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
                $donhangs = DonHang::with('khachHang')
                                    ->orderBy('ngay_tao', 'desc')
                                    ->get();
            }
            else{
                $khachHang = KhachHang::where('tai_khoan_id', $user->tai_khoan_id)->first();
                if (!$khachHang) {
                return response()->json(['success' => false, 'message' => 'Không tìm thấy thông tin khách hàng'], 404);
                }
                        $donhangs = DonHang::with('khachHang','thanhtoan.phuongThuc')
                                ->where('khach_hang', $khachHang->khach_hang_id)
                                ->orderBy('ngay_tao', 'desc')
                                ->get();
            }
            return response()->json([
            'success' => true,
            'data' => $donhangs
        ]);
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
            return response()->json([
                'success' => false,
                'message' => 'Đơn hàng không tồn tại hoặc bạn không có quyền truy cập.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data'    => $donhang
        ]);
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
                        ->where('trang_thai', 'CHỜ_XÁC_NHẬN')
                        ->first();
        if (!$donhang) {
            return response()->json(['message' => 'Đơn hàng không tồn tại hoặc không thể hủy'], 404);
        }
        DB::beginTransaction();
        try {
            $items = DonHangItem::where('don_hang', $donhang->don_hang_id)->get();
            foreach ($items as $item) {
            $sach = Sach::where(
                'sach_id',
                $item->sach
            )->lockForUpdate()->first();
            if ($sach) {
                $sach->increment(
                    'so_luong_ton',
                    $item->so_luong
                );
            }
        }
        if ($donhang->ma_giam_gia) {
            MaGiamGia::where(
                'ma_id',
                $donhang->ma_giam_gia
            )->increment(
                'so_luong_con_lai'
            );
        }
        $donhang->update([
            'trang_thai' => 'ĐÃ_HỦY'
        ]);
            DB::commit();
            return response()->json([
                'success' => true,
                'message' => 'Đơn hàng đã được hủy thành công và hoàn trả số lượng vào kho.'
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Quá trình hủy đơn hàng thất bại: ' . $e->getMessage()
            ], 500);
        }
    }
    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'trang_thai' => 'required|string',
        ]);
        $donHang = DonHang::findOrFail($id);
        $currentStatus = $donHang->trang_thai ?? 'CHỜ_XÁC_NHẬN';
        $newStatus = $request->trang_thai;

        $allowedTransitions = [
            'CHỜ_XÁC_NHẬN'   => ['ĐANG_GIAO_HÀNG', 'ĐÃ_HỦY'],
            'ĐANG_GIAO_HÀNG' => ['ĐÃ_GIAO_HÀNG'],
            'ĐÃ_GIAO_HÀNG'   => [],
            'ĐÃ_HỦY'         => [],
        ];

        if ($currentStatus === $newStatus) {
            return response()->json(['message' => 'Đơn hàng đã ở trạng thái này rồi'], 200);
        }
        if (!isset($allowedTransitions[$currentStatus]) || !in_array($newStatus, $allowedTransitions[$currentStatus])) {
            return response()->json([
                'message' => "Không thể chuyển đơn hàng từ {$currentStatus} sang {$newStatus}"
            ], 400);
        }

        $donHang->trang_thai = $newStatus;
        $donHang->save();

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật trạng thái thành công'
        ]);
    }
    public function checkPaymentStatus($id)
        {
            $donHang = DonHang::with('thanhtoan')->find($id);

            if (!$donHang) {
                return response()->json(['success' => false, 'message' => 'Không tìm thấy đơn hàng'], 404);
            }

            $isPaid = $donHang->thanhtoan && (int)$donHang->thanhtoan->trang_thai === 1;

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
        return response()->json([
            'success' => true,
            'data' => $sachs
        ]);
    }
    public function adminStoreOrder(Request $request)
    {
        $request->validate([
            'tai_khoan_id' => 'required|exists:taikhoan,tai_khoan_id',
            'ho_ten' => 'required|string|max:255',
            'so_dien_thoai' => 'required|string|max:20',
            'dia_chi' => 'required|string',
            'phuong_thuc_thanh_toan' => 'required|in:COD,TRANS',
            'items' => 'required|array|min:1',
            'items.*.sach_id' => 'required|exists:sach,sach_id',
            'items.*.so_luong' => 'required|integer|min:1',
        ]);
        DB::beginTransaction();
        try {
            $khachHang = KhachHang::where(
                'tai_khoan_id',
            $request->tai_khoan_id
            )->first();
            if (!$khachHang) {
                throw new \Exception("Không tìm thấy khách hàng.");
            }
            $gioHang = GioHang::where(
                'khach_hang_id',
            $khachHang->khach_hang_id
            )->first();
            if (!$gioHang) {
                throw new \Exception("Khách hàng chưa có giỏ hàng.");
            }
            $tongTien = 0;
            $tongSoLuong = 0;
            $chiTietDonHang = [];
            foreach ($request->items as $item) {
                $sach = Sach::find($item['sach_id']);
                if (!$sach) {
                    throw new \Exception("Sách không tồn tại.");
                }
                if ($sach->so_luong_ton < $item['so_luong']) {
                    throw new \Exception("Sách '{$sach->ten_sach}' không đủ số lượng trong kho.");
                }
                $thanhTien = $item['so_luong'] * $sach->gia;
                $tongTien += $thanhTien;
                $tongSoLuong += $item['so_luong'];
                $chiTietDonHang[] = [
                    'sach' => $sach->sach_id,
                    'so_luong' => $item['so_luong'],
                    'don_gia' => $sach->gia,
                    'thanh_tien' => $thanhTien,
                ];
                $sach->decrement('so_luong_ton', $item['so_luong']);
            }
            $donHang = DonHang::create([
                'ngay_tao' => now(),
                'khach_hang' => $khachHang->khach_hang_id,
                'gio_hang' => $gioHang->gio_hang_id,
                'ten_nguoi_nhan' => $request->ho_ten,
                'sdt_nguoi_nhan' => $request->so_dien_thoai,
                'dia_chi_giao_hang' => $request->dia_chi,
                'ghi_chu' => $request->input('ghi_chu', 'Admin tạo đơn tại quầy'),
                'tong_tien' => $tongTien,
                'thanh_tien' => $tongTien,
                'so_tien_giam' => 0,
                'so_luong_sach' => $tongSoLuong,
                'trang_thai' => 'CHỜ XÁC NHẬN',
                'phuong_thuc_thanh_toan' => $request->phuong_thuc_thanh_toan,
            ]);
            ThanhToan::create([
                'don_hang' => $donHang->don_hang_id,
                'phuong_thuc_id' => $request->phuong_thuc_thanh_toan === 'COD' ? 1 : 2,
                'so_tien' => $tongTien,
                'trang_thai' => $request->phuong_thuc_thanh_toan === 'COD' ? 0 : 1,
                'noi_dung_ck' =>"DH".$donHang->don_hang_id,
                'ngay_tao' => now(),
            ]);
            foreach ($chiTietDonHang as $chiTiet) {
                $chiTiet['don_hang'] = $donHang->don_hang_id;
                DonHangItem::create($chiTiet);
            }
            DB::commit();
            return response()->json([
                'success' => true,
                'message' => 'Tạo đơn hàng thành công!',
                'don_hang_id' => $donHang->don_hang_id
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }
    public function searchOrder(Request $request)
    {
        try {
            $keyword = trim($request->keyword);
            $orders = DonHang::where('don_hang_id', 'like', "%{$keyword}%")
                ->orWhere('sdt_nguoi_nhan', 'like', "%{$keyword}%")
                ->get();
            return response()->json([
                'success' => true,
                'data' => $orders
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile()
            ],500);
        }
    }
}