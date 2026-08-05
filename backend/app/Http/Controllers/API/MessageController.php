<?php

namespace App\Http\Controllers\API;

use App\Models\Message;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    public function index(Request $request)
    {
        $conversationId = $request->input('conversation_id');

        $messages = Message::where('conversation_id', $conversationId)
                           ->with('sender')
                           ->orderBy('created_at', 'asc')
                           ->get();

        return response()->json($messages);
    }
    public function store(Request $request)
    {
        $request->validate([
            'conversation_id' => 'required|exists:conversations,id',
            'sender_id' => 'required|exists:taikhoan,tai_khoan_id',
            'content' => 'required|string',
        ]);
        $message = Message::create([
            'conversation_id' => $request->conversation_id,
            'sender_id' => $request->sender_id,
            'content' => $request->content,
            'is_read' => false,
        ]);
        $message->load('sender');
        return response()->json([
            'message' => 'Gửi tin nhắn thành công!',
            'data' => $message
        ], 201);
    }
    public function update(Request $request, $id)
    {
        $message = Message::findOrFail($id);
        $message->update(['is_read' => true]);

        return response()->json(['message' => 'Đã cập nhật trạng thái đã đọc!']);
    }
    public function destroy($id)
    {
        $message = Message::findOrFail($id);
        $message->delete();

        return response()->json(['message' => 'Đã xóa tin nhắn thành công!']);
    }
    public function markAllAsRead(Request $request)
    {
        $request->validate([
            'conversation_id' => 'required|exists:conversations,id',
            'tai_khoan_id' => 'required|exists:taikhoan,tai_khoan_id',
        ]);

        Message::where('conversation_id', $request->conversation_id)
              ->where('sender_id', '!=', $request->tai_khoan_id)
              ->where('is_read', false)
              ->update(['is_read' => true]);

        return response()->json(['message' => 'Đã cập nhật trạng thái đã đọc cho tất cả tin nhắn!']);
    }
}