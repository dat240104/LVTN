<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MaGiamGia extends Model
{
    protected $table = 'ma_giam_gia';
    
    protected $primaryKey = 'ma_id';
    
    protected $fillable = [
        'code',
        'phan_tram_giam',
        'so_luong_con_lai',
        'ngay_bat_dau',
        'ngay_ket_thuc',
        'chien_dich_id',
    ];

    public $timestamps = false;
    public function chienDich()
    {
        return $this->belongsTo(ChienDich::class, 'chien_dich_id', 'chien_dich_id');
    }
    public function donHangs()
    {
        return $this->hasMany(DonHang::class,'ma_giam_gia','ma_id');
    }
}
