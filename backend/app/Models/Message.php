<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    use HasFactory;

    protected $table = 'messages';
    protected $fillable = ['conversation_id', 'sender_id', 'content', 'is_read'];

    // Tin nhắn thuộc về một phòng chat
    public function conversation()
    {
        return $this->belongsTo(Conversation::class, 'conversation_id');
    }

    // Tin nhắn được gửi bởi một tài khoản
    public function sender()
    {
        return $this->belongsTo(Taikhoan::class, 'sender_id', 'tai_khoan_id');
    }
}
