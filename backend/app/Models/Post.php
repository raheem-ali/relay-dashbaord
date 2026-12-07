<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Post extends Model
{
    protected $fillable = ['workspace_id', 'user_id', 'text', 'networks', 'media', 'scheduled_at', 'status', 'metrics', 'note'];

    protected function casts(): array
    {
        return ['networks' => 'array', 'media' => 'array', 'metrics' => 'array', 'scheduled_at' => 'datetime'];
    }

    public function workspace(): BelongsTo { return $this->belongsTo(Workspace::class); }
    public function author(): BelongsTo { return $this->belongsTo(User::class, 'user_id'); }
    public function deliveries(): \Illuminate\Database\Eloquent\Relations\HasMany { return $this->hasMany(PostDelivery::class); }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'text' => $this->text,
            'networks' => $this->networks,
            'media' => $this->media ?? [],
            'at' => $this->scheduled_at ? $this->scheduled_at->getTimestamp() * 1000 : null,
            'status' => $this->status,
            'by' => $this->author?->name,
            'byId' => $this->user_id,
            'metrics' => $this->metrics,
            'note' => $this->note,
            'errors' => $this->relationLoaded('deliveries') ? $this->deliveries->where('status', 'failed')->mapWithKeys(fn ($d) => [$d->network => $d->error]) : (object) [],
        ];
    }
}
