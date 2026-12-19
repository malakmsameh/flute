<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Conversation extends Model
{
    use HasFactory;
    protected $fillable = ['course_id', 'user_id', 'instructor_id'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function instructor(): BelongsTo { return $this->belongsTo(Instructor::class); }
    public function course(): BelongsTo { return $this->belongsTo(Course::class); }
    public function messages(): HasMany { return $this->hasMany(Message::class); }
}
