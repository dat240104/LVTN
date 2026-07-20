<?php

namespace App\Http\Controllers\API;

use App\Models\TacGia;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class TacGiaController
{
    public function index(): JsonResponse
    {
        $tacGia = TacGia::orderBy('ten_tac_gia', 'asc')->get();
        return response()->json([
            'success' => true,
            'message' => 'Lấy danh sách tác giả thành công',
            'data' => $tacGia
        ], 200);
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validatedData = $request->validate([
                'ten_tac_gia'    => 'required|string|max:255',
                'but_danh'       => 'nullable|string|max:255',
                'nam_sinh'       => 'nullable|date',
                'nam_mat'        => [
                    'nullable',
                    'date',
                    'after_or_equal:nam_sinh'
                ],
                'que_quan'       => 'nullable|string|max:255',
                'tieu_su'        => 'nullable|string',
            ], [
                'nam_mat.after_or_equal' => 'Ngày mất không được thấp hơn ngày sinh.',
            ]);

            $tacGia = TacGia::create($validatedData);

            return response()->json([
                'success' => true,
                'message' => 'Thêm tác giả thành công',
                'data'    => $tacGia
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors'  => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Đã xảy ra lỗi: ' . $e->getMessage()
            ], 500);
        }
    }
    // Xem chi tiết
    public function show($id): JsonResponse
    {
        $tacGia = TacGia::findOrFail($id);
        return response()->json(['success' => true, 'data' => $tacGia], 200);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $tacGia = TacGia::findOrFail($id);
        
        $validatedData = $request->validate([
            'ten_tac_gia' => 'required|string|max:255',
            'but_danh'    => 'nullable|string',
            'nam_sinh'    => 'nullable',
            'nam_mat'     => 'nullable',
            'que_quan'    => 'nullable|string',
            'tieu_su'     => 'nullable|string',
        ]);
        $tacGia->update($validatedData);
        return response()->json(['success' => true, 'message' => 'Cập nhật thành công'], 200);
    }
    public function destroy($id): JsonResponse
    {
        $tacGia = TacGia::find($id);

        if (!$tacGia) {
            return response()->json([
                'success' => false,
                'message' => 'Không tìm thấy tác giả'
            ], 404);
        }
        if ($tacGia->sach()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Không thể xóa vì tác giả này đang có sách liên kết với sách'
            ], 409);
        }
        $tacGia->delete();
        return response()->json([
            'success' => true,
            'message' => 'Xóa tác giả thành công'
        ], 200);
    }
    public function search(Request $request)
    {
        try {
            $query = $request->input('q');
            $tacGia = TacGia::where('ten_tac_gia', 'like', "%{$query}%")
                            ->orWhere('but_danh', 'like', "%{$query}%")
                            ->get();
            return response()->json(['success' => true, 'data' => $tacGia]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Lỗi hệ thống'], 500);
        }
    }
}
