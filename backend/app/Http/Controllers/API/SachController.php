<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\GioHangItem;
use App\Models\Sach;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Cloudinary\Cloudinary;
use Illuminate\Support\Facades\DB;

class SachController extends Controller
{
    private function getCloudinaryInstance()
    {
        $cloudinaryUrl = env('CLOUDINARY_URL');
        if (!$cloudinaryUrl) {
            throw new \Exception('Cấu hình CLOUDINARY_URL không tồn tại trong file .env');
        }
        return new Cloudinary($cloudinaryUrl);
    }

    private function getPublicIdFromUrl($url)
    {
        if (empty($url)) return null;
            $parts = explode('/api_uploads/', $url);
        if (count($parts) < 2) return null;
            $filename = 'api_uploads/' . explode('.', $parts[1])[0];
        return $filename;
    }
    public function index(Request $request)
    {
        $search = $request->input('search');
        $perPage = $request->input('size', 8);
        $query = Sach::with(['loaiSach', 'tacGia', 'chienDich.maGiamGias']);
        if (!empty($search)) {
            $query->where(function($q) use ($search) {
                $q->where('ten_sach', 'LIKE', '%' . $search . '%')
                ->orWhereHas('tacGia', function($subQ) use ($search) {
                    $subQ->where('ten_tac_gia', 'LIKE', '%' . $search . '%');
                });
            });
        }
        $sachs = $query->paginate($perPage);
        $sachs->getCollection()->transform(function ($sach) {
            $phanTramSale = 0;
            if ($sach->chienDich && $sach->chienDich->trang_thai == 1 && $sach->chienDich->maGiamGias) {
                $maGiam = $sach->chienDich->maGiamGias->first();
                $ngayBatDau = $sach->chienDich->ngay_bat_dau;
                $ngayKetThuc = $sach->chienDich->ngay_ket_thuc;
                if ($maGiam && (!$ngayBatDau || !$ngayKetThuc || now()->between($ngayBatDau, $ngayKetThuc))) {
                    $phanTramSale = (float) $maGiam->phan_tram_giam;
                }
            }
            $giaGoc = (float) $sach->gia;
            $sach->gia_ban = $phanTramSale > 0 ? $giaGoc * (1 - $phanTramSale / 100) : $giaGoc;
            $sach->phan_tram_sale = $phanTramSale;
            return $sach;
        });

        return response()->json($sachs);
    }
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'ten_sach'     => 'required|string|max:255',
            'gia'          => 'required|numeric|min:0',
            // Đã bỏ validate 'so_luong_ton'
            'loai_sach'    => 'nullable|integer',
            'nha_xuat_ban' => 'nullable|string|max:255',
            'mo_ta'        => 'nullable|string',
            'trang_thai'   => 'required|integer|in:0,1',
            'trong_luong'  => 'nullable|integer|min:0',
            'so_trang'     => 'nullable|integer|min:0',
            'chieu_dai'    => 'required|numeric|min:0',
            'chieu_rong'   => 'required|numeric|min:0',
            'chieu_cao'    => 'required|numeric|min:0',
            'anh_bia'      => 'nullable|string',
            'chien_dich'   => 'nullable|exists:chien_dich,chien_dich_id',
            'tac_gia_ids'  => 'required|array',
            'tac_gia_ids.*'=> 'exists:tac_gia,tac_gia_id'
        ]);

        try {
            $tacGiaIds = $validatedData['tac_gia_ids'];
            unset($validatedData['tac_gia_ids']);

            $sach = new Sach($validatedData);
            $sach->so_luong_ton = 0; // Mặc định luôn bằng 0 khi tạo mới
            $sach->anh_bia = '';
            $sach->save();

            if ($request->hasFile('anh_bia_file')) {
                $file = $request->file('anh_bia_file');
                $cloudinary = $this->getCloudinaryInstance();
                $publicId = $sach->sach_id;
                $result = $cloudinary->uploadApi()->upload($file->getRealPath(), [
                    'folder' => 'api_uploads',
                    'public_id' => $publicId,
                    'resource_type' => 'auto',
                ]);
                if (isset($result['secure_url'])) {
                    $sach->anh_bia = $result['secure_url'];
                    $sach->save();
                }
            }
            $sach->tacGia()->sync($tacGiaIds);

            return response()->json([
                'success' => true,
                'message' => 'Thêm sách mới và đồng bộ ảnh lên Cloudinary thành công!',
                'data' => $sach
            ], 201);
        } catch (\Exception $e) {
            if (isset($sach) && $sach->exists && empty($sach->anh_bia) && $request->hasFile('anh_bia_file')) {
                $sach->delete();
            }
            return response()->json([
                'success' => false,
                'message' => 'Lỗi thêm sách: ' . $e->getMessage()
            ], 500);
        }
    }
    public function show($id)
    {
        $sach = Sach::with(['loaiSach', 'tacGia', 'chienDich.maGiamGias'])->findOrFail($id);

        $phanTramSale = 0;

        // Kiểm tra xem sách có chiến dịch và chiến dịch có mảng ma_giam_gias hay không
        if ($sach->chienDich && $sach->chienDich->maGiamGias && count($sach->chienDich->maGiamGias) > 0) {
            // Lấy phần trăm giảm từ mã giảm giá đầu tiên
            $phanTramSale = (float) $sach->chienDich->maGiamGias->first()->phan_tram_giam;
        }

        $giaGoc = (float) $sach->gia;
        $sach->gia_ban = $phanTramSale > 0 ? $giaGoc * (1 - $phanTramSale / 100) : $giaGoc;
        $sach->phan_tram_sale = $phanTramSale;

        return response()->json([
            'success' => true,
            'data' => $sach
        ]);
    }
    public function update(Request $request, $id)
    {
        $sach = Sach::findOrFail($id);

        $validatedData = $request->validate([
            'ten_sach'     => 'sometimes|required|string|max:255',
            'gia'          => 'sometimes|required|numeric|min:0',
            // Đã bỏ validate 'so_luong_ton'
            'loai_sach'    => 'sometimes|required|integer',
            'nha_xuat_ban' => 'nullable|string|max:255',
            'mo_ta'        => 'nullable|string',
            'trang_thai'   => 'sometimes|required|integer|in:0,1',
            'trong_luong'  => 'nullable|integer|min:0',
            'so_trang'     => 'nullable|integer|min:0',
            'chieu_dai'    => 'required|numeric|min:0',
            'chieu_rong'   => 'required|numeric|min:0',
            'chieu_cao'    => 'required|numeric|min:0',
            'anh_bia'      => 'nullable|string',
            'chien_dich'   => 'nullable|string',
            'tac_gia_ids'  => 'nullable|array',
            'tac_gia_ids.*'=> 'exists:tac_gia,tac_gia_id'
        ]);

        try {
            if ($request->hasFile('anh_bia_file')) {
                $file = $request->file('anh_bia_file');
                $cloudinary = $this->getCloudinaryInstance();

                $oldPublicId = $this->getPublicIdFromUrl($sach->anh_bia);
                if ($oldPublicId) {
                    $cloudinary->uploadApi()->destroy($oldPublicId);
                }

                $result = $cloudinary->uploadApi()->upload($file->getRealPath(), [
                    'folder' => 'api_uploads',
                    'resource_type' => 'auto',
                ]);

                if (isset($result['secure_url'])) {
                    $validatedData['anh_bia'] = $result['secure_url'];
                }
            }

            // Chặn cập nhật so_luong_ton khi sửa sách
            $dataToUpdate = collect($validatedData)
                ->except(['tac_gia_ids', 'so_luong_ton'])
                ->toArray();

            $sach->update($dataToUpdate);

            if (isset($validatedData['tac_gia_ids'])) {
                $sach->tacGia()->sync($validatedData['tac_gia_ids']);
            }

            return response()->json([
                'success' => true,
                'message' => 'Cập nhật thành công!',
                'data' => $sach->load('tacGia')
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi cập nhật: ' . $e->getMessage()
            ], 500);
        }
    }

    public function destroy($id)
    {
        $sach = Sach::findOrFail($id);

        try {
            $inCart = GioHangItem::where('sach', $id)->exists();
            if ($inCart) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không thể xóa vì sách này đang có trong giỏ hàng của khách hàng!'
                ], 409);
            }

            $hasActiveOrders = DB::table('donhangitem')
                ->join('donhang', 'donhangitem.don_hang', '=', 'donhang.don_hang_id')
                ->where('donhangitem.sach', $id)
                ->whereNotIn('donhang.trang_thai', ['ĐÃ_GIAO_HÀNG', 'ĐÃ_HỦY', 3, 4])
                ->exists();

            if ($hasActiveOrders) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không thể xóa vì sách này đang nằm trong các đơn hàng chưa hoàn thành hoặc chưa bị hủy!'
                ], 409);
            }
            $publicId = $this->getPublicIdFromUrl($sach->anh_bia);
            if ($publicId) {
                $cloudinary = $this->getCloudinaryInstance();
                $cloudinary->uploadApi()->destroy($publicId);
            }
            $completedOrCancelledOrderIds = DB::table('donhang')
                ->whereIn('trang_thai', ['hoan_thanh', 'da_huy', 'ĐÃ_GIAO_HÀNG', 'ĐÃ_HỦY', 3, 4])
                ->pluck('don_hang_id');
            DB::table('donhangitem')
                ->where('sach', $id)
                ->whereIn('don_hang', $completedOrCancelledOrderIds)
                ->delete();
            $sach->delete();
            return response()->json([
                'success' => true,
                'message' => 'Đã xóa sản phẩm và giải phóng ảnh trên Cloudinary thành công!'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi hệ thống khi xóa sản phẩm: ' . $e->getMessage()
            ], 500);
        }
    }

    public function filter(Request $request)
    {
        $query = Sach::with(['loaiSach', 'chienDich.maGiamGias']);
        if ($request->filled('loai_sach_id')) {
            $query->where('loai_sach', $request->loai_sach_id);
        }
        if ($request->filled('nha_xuat_ban')) {
            $query->where('nha_xuat_ban', 'LIKE', '%' . $request->nha_xuat_ban . '%');
        }
        if ($request->filled('gia_min')) {
            $query->where('gia', '>=', $request->gia_min);
        }
        if ($request->filled('gia_max')) {
            $query->where('gia', '<=', $request->gia_max);
        }
        if ($request->filled('sort_by')) {
            switch ($request->sort_by) {
                case 'gia_tang': $query->orderBy('gia', 'asc'); break;
                case 'gia_giam': $query->orderBy('gia', 'desc'); break;
                case 'moi_nhat': default: $query->orderBy('sach_id', 'desc'); break;
            }
        } else {
            $query->orderBy('sach_id', 'desc');
        }
        $sachs = $query->paginate(12);
        $sachs->getCollection()->transform(function ($sach) {
            $phanTramSale = 0;
                if ($sach->chienDich && (int) $sach->chienDich->trang_thai === 1 && $sach->chienDich->maGiamGias && count($sach->chienDich->maGiamGias) > 0) {
                $ngayBatDau = $sach->chienDich->ngay_bat_dau;
                $ngayKetThuc = $sach->chienDich->ngay_ket_thuc;
                if (!$ngayBatDau || !$ngayKetThuc || now()->between($ngayBatDau, $ngayKetThuc)) {
                    $phanTramSale = (float) $sach->chienDich->maGiamGias->first()->phan_tram_giam;
                }
            }
            $giaGoc = (float) $sach->gia;
            $sach->gia_ban = $phanTramSale > 0 ? $giaGoc * (1 - $phanTramSale / 100) : $giaGoc;
            $sach->phan_tram_sale = $phanTramSale;
            return $sach;
        });

        return response()->json([
            'success' => true,
            'data'    => $sachs
        ]);
    }
    public function search(Request $request)
    {
        try {
            $keyword = $request->input('search') ?? $request->input('q');
            $loaiSachId = $request->input('loai_sach_id');
            $nhaXuatBan = $request->input('nha_xuat_ban');
            $giaMin = $request->input('gia_min');
            $giaMax = $request->input('gia_max');
            $sortBy = $request->input('sort_by', 'moi_nhat');

            $query = Sach::with(['loaiSach', 'tacGia']);

            if ($keyword && trim($keyword) !== '') {
                $rawKeyword = trim($keyword);
                $asciiKeyword = Str::ascii($rawKeyword);
                $searchTerm = '%' . $asciiKeyword . '%';
                $soundexKey = soundex($rawKeyword);

                $query->where(function ($q) use ($searchTerm, $asciiKeyword, $soundexKey, $rawKeyword) {
                    // 1. Tìm kiếm truyền thống (LIKE có dấu, không dấu)
                    $q->where('ten_sach', 'LIKE', '%' . $rawKeyword . '%')
                      ->orWhere('ten_sach', 'LIKE', $searchTerm)
                      ->orWhereHas('loaiSach', function ($subQuery) use ($searchTerm, $rawKeyword) {
                          $subQuery->where('ten_loai', 'LIKE', '%' . $rawKeyword . '%')
                                   ->orWhere('ten_loai', 'LIKE', $searchTerm);
                      })
                      ->orWhereHas('tacGia', function ($subQuery) use ($searchTerm, $rawKeyword) {
                          $subQuery->where('ten_tac_gia', 'LIKE', '%' . $rawKeyword . '%')
                                   ->orWhere('ten_tac_gia', 'LIKE', $searchTerm);
                      });
                    if (strlen($rawKeyword) >= 3) {
                        $q->orWhereRaw('SOUNDEX(ten_sach) = ?', [$soundexKey])
                          ->orWhereHas('loaiSach', function ($subQuery) use ($soundexKey) {
                              $subQuery->whereRaw('SOUNDEX(ten_loai) = ?', [$soundexKey]);
                          })
                          ->orWhereHas('tacGia', function ($subQuery) use ($soundexKey) {
                              $subQuery->whereRaw('SOUNDEX(ten_tac_gia) = ?', [$soundexKey]);
                          });
                    }
                });
            }
            if ($loaiSachId && $loaiSachId !== '') {
                $query->where('loai_sach_id', $loaiSachId);
            }
            if ($nhaXuatBan && trim($nhaXuatBan) !== '') {
                $query->where('nha_xuat_ban', 'LIKE', '%' . trim($nhaXuatBan) . '%');
            }
            if ($giaMin !== null && $giaMin !== '') {
                $query->where('gia', '>=', $giaMin);
            }
            if ($giaMax !== null && $giaMax !== '') {
                $query->where('gia', '<=', $giaMax);
            }

            switch ($sortBy) {
                case 'gia_tang':
                    $query->orderBy('gia', 'asc');
                    break;
                case 'gia_giam':
                    $query->orderBy('gia', 'desc');
                    break;
                case 'moi_nhat':
                default:
                    $query->orderBy('sach_id', 'desc');
                    break;
            }
            $perPage = 12;
            $books = $query->paginate($perPage);
            return response()->json([
                'success' => true,
                'data' => [
                    'data' => $books->items(),
                    'current_page' => $books->currentPage(),
                    'last_page' => $books->lastPage(),
                    'total' => $books->total()
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi server: ' . $e->getMessage()
            ], 500);
        }
    }
    public function suggest(Request $request)
    {
        $keyword = $request->input('q');
        if (!$keyword || trim($keyword) === '') {
            return response()->json(['success' => true, 'data' => []]);
        }

        $rawKeyword = trim($keyword);
        $searchTerm = '%' . $rawKeyword . '%';
        $asciiKeyword = Str::ascii($rawKeyword);
        $searchAsciiTerm = '%' . $asciiKeyword . '%';
        $soundexKey = soundex($rawKeyword);

        // Lấy sách khớp với từ khóa (hỗ trợ LIKE và SOUNDEX cho cả tên sách, thể loại, tác giả)
        $sachGoiY = Sach::with(['tacGia', 'loaiSach'])
            ->where(function ($q) use ($searchTerm, $searchAsciiTerm, $soundexKey, $rawKeyword) {
                // 1. Khớp theo tên sách, thể loại, tác giả
                $q->where('ten_sach', 'LIKE', $searchTerm)
                  ->orWhere('ten_sach', 'LIKE', $searchAsciiTerm)
                  ->orWhereHas('loaiSach', function ($subQuery) use ($searchTerm, $searchAsciiTerm) {
                      $subQuery->where('ten_loai', 'LIKE', $searchTerm)
                               ->orWhere('ten_loai', 'LIKE', $searchAsciiTerm);
                  })
                  ->orWhereHas('tacGia', function ($subQuery) use ($searchTerm, $searchAsciiTerm) {
                      $subQuery->where('ten_tac_gia', 'LIKE', $searchTerm)
                               ->orWhere('ten_tac_gia', 'LIKE', $searchAsciiTerm);
                  });

                // 2. Khớp mở rộng bằng SOUNDEX khi từ từ khóa có từ 3 ký tự trở lên
                if (strlen($rawKeyword) >= 3) {
                    $q->orWhereRaw('SOUNDEX(ten_sach) = ?', [$soundexKey])
                      ->orWhereHas('loaiSach', function ($subQuery) use ($soundexKey) {
                          $subQuery->whereRaw('SOUNDEX(ten_loai) = ?', [$soundexKey]);
                      })
                      ->orWhereHas('tacGia', function ($subQuery) use ($soundexKey) {
                          $subQuery->whereRaw('SOUNDEX(ten_tac_gia) = ?', [$soundexKey]);
                      });
                }
            })
            ->limit(5)
            ->get()
            ->map(function ($sach) {
                $tenTacGia = $sach->tacGia->pluck('ten_tac_gia')->implode(', ');
                $tenLoai = $sach->loaiSach->ten_loai ?? '';

                return [
                    'ten_sach' => $sach->ten_sach,
                    'tac_gia'  => $tenTacGia,
                    'the_loai' => $tenLoai
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $sachGoiY
        ]);
    }
    public function tonKho()
    {
        $data = Sach::select(
            'sach_id',
            'ten_sach',
            'so_luong_ton'
        )->get();
        return response()->json([
            'success' => true,
            'data' => $data
        ]);
    }
}
