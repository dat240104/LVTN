<?php

namespace App\Console\Commands;

use App\Http\Controllers\API\DonHangController;
use App\Models\DonHang;
use App\Models\DonHangItem;
use App\Models\MaGiamGia;
use App\Models\Sach;
use App\Models\ThanhToan;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Psy\Command\Command;

class CancelExpiredOrders extends Command
{
    protected $signature = 'orders:cancel-expired';
    protected $description = 'Tự động quét và hủy các đơn hàng CHỜ_THANH_TOÁN quá 5 phút';

    public function handle()
    {
        $expiredTime = Carbon::now()->subMinutes(5);
        $expiredOrders = ThanhToan::where('trang_thai',0)
            ->where('ngay_tao', '<=', $expiredTime)
            ->get();
        $count = 0;
        foreach ($expiredOrders as $order) {
            DB::beginTransaction();
            try {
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
                $count++;
            } catch (\Exception $e) {
                DB::rollBack();
            }
        }
        return 0;
    }
}