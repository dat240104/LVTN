<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('ma_giam_gia', function (Blueprint $table) {
        $table->id('ma_id');
        $table->string('code')->unique();
        $table->decimal('phan_tram_giam', 5, 2);
        $table->integer('so_luong_con_lai');
        $table->dateTime('ngay_bat_dau');
        $table->dateTime('ngay_ket_thuc');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ma_giam_gia');
    }
};
