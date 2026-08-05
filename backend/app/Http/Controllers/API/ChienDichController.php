<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\API\Controller;
use App\Models\ChienDich;
use Carbon\Carbon;
use Illuminate\Http\Request;

class ChienDichController extends Controller
{
    public function index()
    {
        ChienDich::where('ngay_ket_thuc', '<', now())
        ->where('trang_thai', 1)
        ->update([
            'trang_thai' => 0
        ]);
        $chienDichs = ChienDich::all();
        return response()->json([
            'success' => true,
            'data' => $chienDichs
        ]);
    }
    public function store(Request $request)
    {
        $validated = $request->validate([
            'ten_chien_dich' => 'required|string|max:255',
            'mo_ta' => 'nullable|string',
            'ngay_bat_dau' => 'required|date',
            'ngay_ket_thuc' => 'required|date|after_or_equal:ngay_bat_dau'
        ]);
        $validated['trang_thai'] = 1;
        $chienDich = ChienDich::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Thêm chiến dịch thành công',
            'data' => $chienDich
        ], 201);
    }
    public function show($id)
    {
        $chienDich = ChienDich::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $chienDich
        ]);
    }
    public function update(Request $request, $id)
    {
        $chienDich = ChienDich::findOrFail($id);

        $validated = $request->validate([
            'ten_chien_dich' => 'required|string|max:255',
            'mo_ta' => 'nullable|string',
            'ngay_bat_dau' => 'required|date',
            'ngay_ket_thuc' => 'required|date|after_or_equal:ngay_bat_dau'
            
        ]);

        $chienDich->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật chiến dịch thành công',
            'data' => $chienDich
        ]);
    }
    public function destroy($id)
    {
        $chienDich = ChienDich::findOrFail($id);

        $chienDich->delete();

        return response()->json([
            'success' => true,
            'message' => 'Xóa chiến dịch thành công'
        ]);
    }
    public function updateStatus(Request $request, $id)
    {
        $chienDich = ChienDich::findOrFail($id);

        $validated = $request->validate([
            'trang_thai' => 'required|in:0,1'
        ]);

        $chienDich->update([
            'trang_thai' => $validated['trang_thai']
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật trạng thái chiến dịch thành công',
            'data' => $chienDich
        ]);
    }
}