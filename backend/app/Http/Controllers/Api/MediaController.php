<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaController extends ApiController
{
    public function store(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);
        $r->validate(['file' => 'required|file|mimes:jpg,jpeg,png,webp|max:5120']);
        $path = $r->file('file')->store("ws-{$w->id}", 'public');

        return response()->json(['url' => Storage::disk('public')->url($path)], 201);
    }
}
