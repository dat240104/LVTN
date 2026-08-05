<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NhaCungCap extends Model
{
    protected $table = 'nha_cung_cap';

    protected $primaryKey = 'ncc_id';
    public $timestamps = false;
    protected $fillable = [
        'ten_ncc',
        'dia_chi',
        'so_dien_thoai',
        'email'
    ];

    public function sach()
    {
        return $this->hasMany(Sach::class,'ncc_id','ncc_id');
    }
    public function phieuNhaps()
    {
        return $this->hasMany(PhieuNhap::class, 'ncc_id', 'ncc_id');
    }
}
