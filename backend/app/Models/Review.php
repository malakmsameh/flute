<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    use HasFactory;
    protected $fillable = [
        'enrollment_id', 'rating', 'comment', 'report_reason', 'reported_at',
        'report_status', 'is_hidden', 'moderated_at', 'moderated_by_admin_id',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'is_hidden' => 'boolean',
            'reported_at' => 'datetime',
            'moderated_at' => 'datetime',
        ];
    }

    public function enrollment(): BelongsTo { return $this->belongsTo(Enrollment::class); }

    public function moderatedByAdmin(): BelongsTo { return $this->belongsTo(Admin::class, 'moderated_by_admin_id'); }
}
