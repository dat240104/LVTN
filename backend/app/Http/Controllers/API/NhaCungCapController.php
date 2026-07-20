<?php

namespace App\Http\Controllers\API;
use App\Models\NhaCungCap;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class NhaCungCapController
{
    public function index()
    {
        return response()->json([
            'success' => true,
            'data' => NhaCungCap::orderBy('ten_ncc')->get()
        ]);
    }

    public function create()
    {
        return response()->json([
            'message' => 'API does not support create view'
        ], 405);
    }
    public function store(Request $request)
    {
        $validated = $request->validate([
            'ten_ncc' => [
                'required',
                'string',
                'max:255',
                'unique:nha_cung_cap,ten_ncc'
            ],
            'dia_chi' => 'nullable|string|max:255',
            'so_dien_thoai' => [
                'required',
                'regex:/^[0-9]{10,11}$/'
            ],
            'email' => [
                'nullable',
                'email',
                'max:255',
                'unique:nha_cung_cap,email'
            ]
        ]);

        $ncc = NhaCungCap::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Thêm nhà cung cấp thành công',
            'data' => $ncc
        ], 201);
    }
    public function show(NhaCungCap $nhaCungCap)
    {
        return response()->json([
            'success' => true,
            'data' => $nhaCungCap
        ]);
    }
    public function update(Request $request, $id)
    {
        $nhacungcap = NhaCungCap::findOrFail($id);
        $validated = $request->validate([
            'ten_ncc' => [
                'required',
                'string',
                'max:255',
                Rule::unique('nha_cung_cap', 'ten_ncc')
                    ->ignore($nhacungcap->ncc_id, 'ncc_id')
            ],

            'dia_chi' => 'nullable|string|max:255',

            'so_dien_thoai' => [
                'required',
                'regex:/^[0-9]{10,11}$/'
            ],

            'email' => [
                'nullable',
                'email',
                'max:255',
            ]
        ]);

        $nhacungcap->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật nhà cung cấp thành công',
            'data' => $nhacungcap
        ]);
    }

    public function destroy(NhaCungCap $nhaCungCap)
    {
        if ($nhaCungCap->sach()->count() > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Không thể xóa nhà cung cấp vì đang có sách sử dụng'
            ], 422);
        }

        $nhaCungCap->delete();

        return response()->json([
            'success' => true,
            'message' => 'Xóa nhà cung cấp thành công'
        ]);
    }
    public function search(Request $request)
    {
        $keyword = $request->q;

        $nhaCungCap = NhaCungCap::query()
            ->when($keyword, function ($query) use ($keyword) {
                $query->where('ten_ncc', 'like', "%{$keyword}%")
                    ->orWhere('so_dien_thoai', 'like', "%{$keyword}%");
            })
            ->orderBy('ten_ncc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $nhaCungCap
        ]);
    }
}
