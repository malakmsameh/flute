<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    use HasFactory;
    protected $fillable = [
        'enrollment_id', 'amount', 'currency', 'payment_method',
        'transaction_id', 'gateway_reference', 'status', 'paid_at',
    ];
    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'paid_at' => 'datetime'];
    }
    public function enrollment(): BelongsTo { return $this->belongsTo(Enrollment::class); }
}
