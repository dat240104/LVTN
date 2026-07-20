<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
    {
        Schema::create('tac_gia', function (Blueprint $table) {
            $table->id('tac_gia_id');
            $table->string('ten_tac_gia');
            $table->string('but_danh')->nullable();
            $table->date('nam_sinh')->nullable();
            $table->date('nam_mat')->nullable();
            $table->string('que_quan')->nullable();
            $table->text('tieu_su')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tac_gia');
    }
};
