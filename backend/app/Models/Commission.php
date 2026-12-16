<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Commission extends Model
{
    use HasFactory;
    protected $fillable = [
        'enrollment_id', 'instructor_id', 'gross_amount', 'commission_rate',
        'commission_amount', 'instructor_amount', 'currency', 'status',
    ];
    protected function casts(): array
    {
        return [
            'gross_amount' => 'decimal:2', 'commission_rate' => 'decimal:2',
            'commission_amount' => 'decimal:2', 'instructor_amount' => 'decimal:2',
        ];
    }
    public function enrollment(): BelongsTo { return $this->belongsTo(Enrollment::class); }
    public function instructor(): BelongsTo { return $this->belongsTo(Instructor::class); }
}
