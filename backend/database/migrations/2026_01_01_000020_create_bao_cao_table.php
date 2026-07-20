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
        Schema::create('bao_cao', function (Blueprint $table) {
            $table->id('bao_cao_id');
            $table->string('ten_bao_cao');
            $table->string('loai_bao_cao');
            
            $table->date('tu_ngay')->nullable();
            $table->date('den_ngay')->nullable();
            
            $table->json('noi_dung');
            
            $table->foreignId('tao_boi')->nullable()->constrained('nhanvien', 'nhan_vien_id'); // Ai là người tạo báo cáo này
            $table->timestamp('ngay_tao')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bao_cao');
    }
};
