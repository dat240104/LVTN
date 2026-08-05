<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\DonHang;
use App\Models\KhachHang;
use App\Models\NhanVien;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Nette\Schema\ValidationException;

class AdminController extends Controller
{
    public function index()
    {
        $khachHangs = KhachHang::with('taiKhoan')->get()->map(function($item) {
            $item->loai_doi_tuong = 'khach_hang';
            return $item;
        });
        $nhanViens = NhanVien::with('taiKhoan')->get()->map(function($item) {
            $item->loai_doi_tuong = 'nhan_vien';
            return $item;
        });
        $allUsers = $khachHangs->concat($nhanViens);
        $page = request()->get('page', 1);
        $perPage = 20;
        $paginatedResults = new LengthAwarePaginator(
            $allUsers->forPage($page, $perPage),
            $allUsers->count(),
            $perPage,
            $page,
            ['path' => request()->url()]
        );
        return response()->json([
            'success' => true,
            'data'    => $paginatedResults
        ]);
    }

    public function getRevenueStats(Request $request)
    {
        $type = $request->input('type', 'day');

        // Thay 'ngay_tao' bằng tên cột thật trong bảng donhang của bạn
        $query = DonHang::where('trang_thai', '!=', 'ĐÃ_HỦY');

        if ($type === 'hour') {
            $stats = $query->select(
                    DB::raw("DATE_FORMAT(ngay_tao, '%H:00') as time"),
                    DB::raw("SUM(tong_tien) as revenue")
                )
                ->whereDate('ngay_tao', today())
                ->groupBy('time')
                ->orderBy('time')
                ->get();
        } elseif ($type === 'day') {
            $stats = $query->select(
                    DB::raw("DATE(ngay_tao) as time"),
                    DB::raw("SUM(tong_tien) as revenue")
                )
                ->where('ngay_tao', '>=', now()->subDays(30))
                ->groupBy('time')
                ->orderBy('time')
                ->get();
        } elseif ($type === 'month') {
            $stats = $query->select(
                    DB::raw("DATE_FORMAT(ngay_tao, '%Y-%m') as time"),
                    DB::raw("SUM(tong_tien) as revenue")
                )
                ->whereYear('ngay_tao', date('Y'))
                ->groupBy('time')
                ->orderBy('time')
                ->get();
        } else {
            $stats = $query->select(
                    DB::raw("YEAR(ngay_tao) as time"),
                    DB::raw("SUM(tong_tien) as revenue")
                )
                ->groupBy('time')
                ->orderBy('time')
                ->get();
        }

        return response()->json([
            'success' => true,
            'data' => $stats
        ]);
    }
}
