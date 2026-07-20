<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\Sach;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Cloudinary\Cloudinary;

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
            if ($sach->chienDich && $sach->chienDich->maGiamGias) {
                $maGiam = $sach->chienDich->maGiamGias->first();
                
                if ($maGiam && now()->between($sach->chienDich->ngay_bat_dau, $sach->chienDich->ngay_ket_thuc)) {
                    $phanTramSale = (float) $maGiam->phan_tram_giam;
                }
            }
            $giaGoc = (float) $sach->gia;
            $sach->gia_ban = $giaGoc * (1 - $phanTramSale / 100);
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
            'so_luong_ton' => 'required|integer|min:0',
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
            'chien_dich'   => 'nullable|string',
            'tac_gia_ids'  => 'required|array',
            'tac_gia_ids.*'=> 'exists:tac_gia,tac_gia_id'
            ]);
        try {
            $tacGiaIds = $validatedData['tac_gia_ids'];
            unset($validatedData['tac_gia_ids']);
            $sach = new Sach($validatedData);
            $sach->anh_bia = '';
            $sach->save();
            if ($request->hasFile('anh_bia_file')) {
                $file = $request->file('anh_bia_file');
                $cloudinary = $this->getCloudinaryInstance();
                $publicId =  $sach->sach_id;
                $result = $cloudinary->uploadApi()->upload($file->getRealPath(), [
                    'folder' => 'api_uploads',
                    'public_id' => $publicId,
                    'resource_type' => 'auto',
                ]);
                print_r($result);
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
        $sach = Sach::with('loaiSach')->findOrFail($id);
        return response()->json([
            'success' => true,
            'data'    => $sach
        ]);
    }
    public function update(Request $request, $id)
    {
        $sach = Sach::findOrFail($id);

        $validatedData = $request->validate([
            'ten_sach'     => 'sometimes|required|string|max:255',
            'gia'          => 'sometimes|required|numeric|min:0',
            'so_luong_ton' => 'sometimes|required|integer|min:0',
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
            $dataToUpdate = collect($validatedData)->except(['tac_gia_ids'])->toArray();
            $sach->update($dataToUpdate);
            $sach->tacGia()->sync($validatedData['tac_gia_ids']);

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
            $publicId = $this->getPublicIdFromUrl($sach->anh_bia);
            if ($publicId) {
                $cloudinary = $this->getCloudinaryInstance();
                $cloudinary->uploadApi()->destroy($publicId);
            }

            $sach->delete();

            return response()->json([
                'success' => true,
                'message' => 'Đã xóa sản phẩm và giải phóng ảnh trên Cloudinary thành công!'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Không thể xóa sản phẩm do ràng buộc dữ liệu: ' . $e->getMessage()
            ], 409);
        }
    }

    public function filter(Request $request)
    {
        $query = Sach::with('loaiSach');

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

        return response()->json([
            'success' => true,
            'data'    => $query->paginate(12)
        ]);
    }

}