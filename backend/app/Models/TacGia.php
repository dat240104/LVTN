<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TacGia extends Model
{
    protected $table = 'tac_gia';
    protected $primaryKey = 'tac_gia_id';
    public $timestamps = false;

    protected $fillable = [
        'ten_tac_gia',
        'but_danh',
        'nam_sinh',
        'nam_mat',
        'que_quan',
        'tieu_su',
    ];
    public function sach()
    {
        return $this->belongsToMany(Sach::class, 'sach_tac_gia', 'tac_gia_id', 'sach_id');
    }
}
