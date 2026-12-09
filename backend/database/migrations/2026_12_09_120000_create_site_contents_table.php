<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('site_contents', function (Blueprint $table) {
            $table->id();
            $table->string('hero_title', 255);
            $table->text('hero_copy')->nullable();
            $table->string('hero_image', 1000)->nullable();
            $table->string('flash_title', 255);
            $table->text('flash_copy')->nullable();
            $table->string('flash_image', 1000)->nullable();
            $table->json('sections')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_contents');
    }
};
