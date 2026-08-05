<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PhieuNhap extends Model
{
    protected $table = 'phieunhap';
    protected $primaryKey = 'phieu_nhap_id';
    protected $keyType = 'int';
    protected $fillable = [
        'ngay_nhap',
        'tong_tien',
        'so_luong',
        'nhan_vien',
        'nha_cung_cap'
    ];
    public $incrementing = true;
    public $timestamps = false;

    public function Sach()
    {
        return $this->belongsTo(Sach::class, 'sach', 'sach_id');
    }
    public function nhanVien()
    {
        return $this->belongsTo(NhanVien::class, 'nhan_vien', 'nhan_vien_id');
    }
    public function chiTiet() {
        return $this->hasMany(PhieuNhapChiTiet::class, 'phieu_nhap_id', 'phieu_nhap_id');
    }
        public function nhaCungCap()
    {
        return $this->belongsTo(NhaCungCap::class, 'nha_cung_cap', 'ncc_id');
    }
}
