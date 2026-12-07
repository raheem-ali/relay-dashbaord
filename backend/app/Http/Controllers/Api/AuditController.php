<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;

class AuditController extends ApiController
{
    public function index(Request $r)
    {
        return $r->user()->account->logs()->with('user')->orderByDesc('id')->limit(100)->get()->map->toApi();
    }
}
