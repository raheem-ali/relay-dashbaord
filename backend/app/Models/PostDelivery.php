<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PostDelivery extends Model
{
    protected $fillable = ['post_id', 'network', 'status', 'external_id', 'url', 'error', 'published_at'];

    protected function casts(): array
    {
        return ['published_at' => 'datetime'];
    }
}
