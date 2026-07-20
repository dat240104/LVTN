<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sach_TacGia extends Model
{
    protected $table = 'sach_tac_gia';

    public $timestamps = false;

    protected $fillable = [
        'sach_id',
        'tac_gia_id'
    ];
}
