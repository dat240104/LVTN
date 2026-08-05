<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class ChienDich extends Model
{
    protected $table = 'chien_dich';
    protected $primaryKey = 'chien_dich_id';
    public $timestamps = false;

    protected $fillable = [
        'ten_chien_dich',
        'mo_ta',
        'trang_thai',
        'ngay_bat_dau',
        'ngay_ket_thuc'
    ];

    public function sach()
    {
        return $this->belongsToMany(
            Sach::class,'sach_chien_dich','chien_dich_id','sach_id'
        );
    }
    public function maGiamGias()
    {
        return $this->hasMany(
            MaGiamGia::class,'chien_dich_id','chien_dich_id'
        );
    }
    public static function capNhatTrangThaiHetHan()
    {
        $now = Carbon::now();

        self::where('trang_thai', '!=', 0)
            ->where('ngay_ket_thuc', '<', $now)
            ->update(['trang_thai' => 0]);
    }
}
