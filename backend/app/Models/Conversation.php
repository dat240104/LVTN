<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Conversation extends Model
{
    use HasFactory;

    protected $table = 'conversations';
    protected $fillable = ['name', 'is_group'];

    // Quan hệ nhiều-nhiều với bảng taikhoan thông qua bảng trung gian
    public function participants()
    {
        return $this->belongsToMany(Taikhoan::class, 'conversation_participants', 'conversation_id', 'tai_khoan_id')
                    ->withTimestamps();
    }

    // Một phòng chat có nhiều tin nhắn
    public function messages()
    {
        return $this->hasMany(Message::class, 'conversation_id');
    }
}
