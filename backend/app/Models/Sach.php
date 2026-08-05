<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sach extends Model
{
    protected $table = 'sach';
    protected $primaryKey = 'sach_id';
    protected $keyType = 'int';
    
    protected $fillable = [
        'ten_sach',
        'nha_xuat_ban',
        'nam_xuat_ban',
        'gia',
        'so_luong_ton',
        'anh_bia',
        'trong_luong',
        'mo_ta',
        'so_trang',
        'chieu_dai',
        'chieu_rong',
        'chieu_cao',
        'trang_thai',
        'loai_sach',
        'chien_dich'
    ];
    public $incrementing = true;
    public $timestamps = false;

    public function loaiSach()
    {
        return $this->belongsTo(LoaiSach::class, 'loai_sach', 'loai_sach_id');
    }
    public function tacGia() {
        return $this->belongsToMany(TacGia::class, 'sach_tac_gia', 'sach_id', 'tac_gia_id');
    }
    public function chienDich()
    {
        return $this->belongsTo(
            ChienDich::class,'chien_dich','chien_dich_id'
        );
    }

}
