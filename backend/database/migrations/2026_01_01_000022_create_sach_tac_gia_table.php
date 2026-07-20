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
        Schema::create('sach_tac_gia', function (Blueprint $table) {
                $table->unsignedBigInteger('sach_id');
                $table->unsignedBigInteger('tac_gia_id');
                
                $table->primary(['sach_id', 'tac_gia_id']);

                $table->foreign('sach_id')->references('sach_id')->on('sach')->onDelete('cascade');
                $table->foreign('tac_gia_id')->references('tac_gia_id')->on('tac_gia')->onDelete('cascade');
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sach_tac_gia');
    }
};
