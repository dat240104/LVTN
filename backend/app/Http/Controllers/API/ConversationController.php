<?php

namespace App\Http\Controllers\API;

use App\Models\Conversation;
use Illuminate\Http\Request;

class ConversationController extends Controller
{
    public function index(Request $request)
    {
        $taiKhoanId = $request->input('tai_khoan_id');
        $conversations = Conversation::whereHas('participants', function($query) use ($taiKhoanId) {
            $query->where('taikhoan.tai_khoan_id', $taiKhoanId);
        })->with('participants')->get();

        return response()->json($conversations);
    }
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'nullable|string|max:100',
            'is_group' => 'boolean',
            'participant_ids' => 'required|array',
        ]);

        $conversation = Conversation::create([
            'name' => $request->name,
            'is_group' => $request->is_group ?? false,
        ]);
        $conversation->participants()->attach($request->participant_ids);
        return response()->json([
            'message' => 'Tạo phòng chat thành công!',
            'data' => $conversation->load('participants')
        ], 201);
    }
    public function show($id)
    {
        $conversation = Conversation::with(['participants', 'messages.sender'])->findOrFail($id);
        return response()->json($conversation);
    }
    public function destroy($id)
    {
        $conversation = Conversation::findOrFail($id);
        $conversation->delete();

        return response()->json(['message' => 'Đã xóa phòng chat thành công!']);
    }
    public function getOrCreateSupportChat(Request $request)
    {
        // 1. Lấy tai_khoan_id của người dùng đang đăng nhập
        $khachHangId = $request->input('tai_khoan_id'); 
        $nhanVienHoTroId = 1; // ID của quản lý/nhân viên trực tổng đài cố định hoặc mặc định

        // 2. Tìm phòng chat 1-1 giữa khách hàng này và nhân viên hỗ trợ
        $conversation = Conversation::where('is_group', false)
            ->whereHas('participants', function($q) use ($khachHangId) {
                // Sửa lại đoạn này để trỏ chính xác cột khóa chính của bảng taikhoan
                $q->where('taikhoan.tai_khoan_id', $khachHangId);
            })
            ->whereHas('participants', function($q) use ($nhanVienHoTroId) {
                $q->where('taikhoan.tai_khoan_id', $nhanVienHoTroId);
            })
            ->first();

        // 3. Nếu chưa có phòng chat nào, tự động tạo mới và gắn kết cả hai vào
        if (!$conversation) {
            $conversation = Conversation::create([
                'name' => 'Hỗ trợ khách hàng',
                'is_group' => false
            ]);
            
            $conversation->participants()->attach([$khachHangId, $nhanVienHoTroId]);
        }

        return response()->json($conversation->load('participants', 'messages.sender'));
    }
}
