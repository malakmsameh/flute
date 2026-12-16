<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InstructorReview extends Model
{
    use HasFactory;
    protected $fillable = ['enrollment_id', 'rating', 'comment'];
    protected function casts(): array { return ['rating' => 'integer']; }
    public function enrollment(): BelongsTo { return $this->belongsTo(Enrollment::class); }
}
