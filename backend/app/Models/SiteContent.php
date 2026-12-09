<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteContent extends Model
{
    protected $fillable = ['hero_title', 'hero_copy', 'hero_image', 'flash_title', 'flash_copy', 'flash_image', 'sections'];

    protected function casts(): array
    {
        return ['sections' => 'array'];
    }
}
