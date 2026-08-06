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
        $cartItemsInput = $request->input('items');
        if (!$cartItemsInput || !is_array($cartItemsInput)) {
            return response()->json([
                'success' => false,
                'message' => 'Danh sách sản phẩm (items) không được để trống hoặc sai định dạng.'
            ], 400);
        }
        $cart = GioHang::with(['giohangitem.Sach.chienDich.maGiamGias'])->where('khach_hang_id', $khachHangId)->first();
        $maGiamGiaId = $request->input('ma_id');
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
        DB::beginTransaction();
        try {
            $tongtien = 0;     
            $thanhtien = 0;     
            $itemsData = [];
            foreach ($cartItemsInput as $item) {
                $sachId = is_array($item['sach'] ?? null) ? ($item['sach']['sach_id'] ?? null) : ($item['sach_id'] ?? $item['sach'] ?? null);
                $muaSoLuong = (int) ($item['so_luong'] ?? 1);
                $sach = Sach::with('chienDich.maGiamGias')->lockForUpdate()->where('sach_id', $sachId)->first(); 
                if (!$sach || $sach->so_luong_ton < $muaSoLuong) {
                    DB::rollBack();
                    return response()->json([
                        'success' => false,
                        'message' => 'Sản phẩm ' . ($sach->ten_sach ?? 'nào đó') . ' không đủ số lượng trong kho.'
                    ], 400);
                }
                $giaGoc = (float) $sach->gia;
                $giaSale = $getGiaSauGiam($sach);
                $tongtien += $giaGoc * $muaSoLuong;
                $thanhtien += $giaSale * $muaSoLuong;
                $itemsData[] = [
                    'sach' => $sach,
                    'sach_id' => $sachId,
                    'so_luong' => $muaSoLuong,
                    'gia_goc' => $giaGoc,
                    'gia_sale' => $giaSale,
                ];
            }
            $sotiengiamCoupon = 0;
            $coupon = null;
            if ($maGiamGiaId) {
                $coupon = MaGiamGia::find($maGiamGiaId);
                if ($coupon && $coupon->so_luong_con_lai > 0) {
                    $sotiengiamCoupon = ($thanhtien * (float)$coupon->phan_tram_giam) / 100;
                }
            }
            $tongTienGiamTatCa = ($tongtien - $thanhtien) + $sotiengiamCoupon;
            $tongTienThanhToan = max(0, $tongtien - $tongTienGiamTatCa);
            foreach ($itemsData as $itemDetail) {
                $itemDetail['sach']->decrement('so_luong_ton', $itemDetail['so_luong']);
            }
            $order = DonHang::create([
                'trang_thai'             =>'CHỜ_XÁC_NHẬN', 
                'tong_tien'              => $tongtien,          
                'thanh_tien'             => $tongTienThanhToan, 
                'so_tien_giam'           => $tongTienGiamTatCa, 
                'ngay_tao'               => now(),
                'khach_hang'             => $khachHangId,
                'gio_hang'               => $cart?->gio_hang_id,  
                'ten_nguoi_nhan'         => $request->input('ho_ten'),
                'sdt_nguoi_nhan'         => $request->input('so_dien_thoai'),
                'dia_chi_giao_hang'      => $request->input('dia_chi'),
                'ghi_chu'                => $request->input('ghi_chu'),
                'ma_giam_gia_id'         => $maGiamGiaId,  
                'phuong_thuc_thanh_toan' => 'ONLINE',
                'so_luong_sach'          => array_sum(array_column($itemsData, 'so_luong')),
            ]);
            $donhangid = $order->don_hang_id;
            $tempSessionId = 'DH' . $donhangid;
            ThanhToan::create([
                'don_hang'       => $order->don_hang_id,
                'phuong_thuc_id' => 2,
                'so_tien'        => $tongTienThanhToan,
                'trang_thai'     => 0,
                'noi_dung_ck'    => $tempSessionId,
                'ngay_tao'       => now(),
            ]);
            foreach ($itemsData as $itemDetail) {
                DonHangItem::create([
                    'don_hang'   => $order->don_hang_id, 
                    'sach'       => $itemDetail['sach_id'],                  
                    'so_luong'   => $itemDetail['so_luong'],
                    'don_gia'    => $itemDetail['gia_goc'],
                    'thanh_tien' => $itemDetail['gia_sale'] * $itemDetail['so_luong']
                ]);
            }
            if ($maGiamGiaId && $coupon) {
                $coupon->decrement('so_luong_con_lai');
            }
            if ($cart && $cart->giohangitem) {
                $cartItemIds = $cart->giohangitem->pluck('gio_hang_item_id');
                if ($cartItemIds->isNotEmpty()) {
                    GioHangItem::whereIn('gio_hang_item_id', $cartItemIds)->delete();
                }
            }
            DB::commit();
            return response()->json([
                'success'         => true,
                'temp_session_id' => $tempSessionId,
                'don_hang_id'     => $order->don_hang_id,
                'so_tien'         => $order->thanh_tien,
                'ngay_tao'        => $order->ngay_tao->format('Y-m-d\TH:i:s'),
                'noi_dung_ck'     => "{$tempSessionId}"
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
            $order = DonHang::where('don_hang_id', $tempSessionId)
                            ->where('trang_thai', 'CHỜ_THANH_TOÁN')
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
            try {
                $order->update([
                    'trang_thai' => 'CHỜ XÁC NHẬN'
                ]);
            } catch (\Exception $exUpdate) {
                throw new \Exception('Lỗi ở bảng DonHang (Cột trạng thái hoặc dữ liệu): ' . $exUpdate->getMessage());
            }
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
            return response()->json([
                'success' => false, 
                'error_message' => $e->getMessage(),
                'at_line' => $e->getLine()
            ], 200); 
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
                $order->update([
                    'trang_thai' => 'ĐÃ_HỦY'
                ]);
                ThanhToan::where('don_hang', $order->don_hang_id)
                    ->where('trang_thai', 0)
                    ->update(['trang_thai' => 2]);
                DB::commit();
                return response()->json([
                    'success' => true, 
                    'message' => 'Đã hủy đơn hàng, hoàn kho và hoàn mã giảm giá thành công do quá thời gian.'
                ]);
            }
            DB::rollBack();
            return response()->json([
                'success' => false, 
                'message' => 'Đơn hàng không tồn tại hoặc đã xử lý trước đó.'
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
            $khachHang = KhachHang::where('tai_khoan_id', $request->tai_khoan_id)->first();
            if (!$khachHang) {
                throw new \Exception("Không tìm thấy khách hàng.");
            }
            $gioHang = GioHang::where('khach_hang_id', $khachHang->khach_hang_id)->first();
            if (!$gioHang) {
                throw new \Exception("Khách hàng chưa có giỏ hàng.");
            }
            $tongTienGoc = 0;
            $tongTienThanhToan = 0;
            $tongSoTienGiam = 0;
            $tongSoLuong = 0;
            $chiTietDonHang = [];
            foreach ($request->items as $item) {
                $sach = Sach::with(['chienDich.maGiamGias'])->find($item['sach_id']);
                if (!$sach) {
                    throw new \Exception("Sách không tồn tại.");
                }
                if ($sach->so_luong_ton < $item['so_luong']) {
                    throw new \Exception("Sách '{$sach->ten_sach}' không đủ số lượng trong kho.");
                }
                $phanTramSale = 0;
                if ($sach->chienDich && $sach->chienDich->trang_thai == 1 && $sach->chienDich->maGiamGias) {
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
                    'sach' => $sach->sach_id,
                    'so_luong' => $item['so_luong'],
                    'don_gia' => $donGiaBan,
                    'thanh_tien' => $thanhTienItem,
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
                'tong_tien' => $tongTienGoc,         
                'so_tien_giam' => $tongSoTienGiam,   
                'thanh_tien' => $tongTienThanhToan,   
                'so_luong_sach' => $tongSoLuong,
                'trang_thai' => 'ĐÃ_GIAO_HÀNG',      
                'phuong_thuc_thanh_toan' => $request->phuong_thuc_thanh_toan,
            ]);
            ThanhToan::create([
                'don_hang' => $donHang->don_hang_id,
                'phuong_thuc_id' => $request->phuong_thuc_thanh_toan === 'COD' ? 1 : 2,
                'so_tien' => $tongTienThanhToan,
                'trang_thai' => 1,
                'noi_dung_ck' => "DH" . $donHang->don_hang_id,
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