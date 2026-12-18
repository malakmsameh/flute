<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LessonMaterial extends Model
{
    use HasFactory;
    protected $hidden = ['disk', 'file_path'];

    protected $fillable = [
        'lesson_id', 'title', 'material_type', 'disk', 'file_path',
        'original_filename', 'mime_type', 'file_size', 'order',
    ];

    protected function casts(): array
    {
        return ['file_size' => 'integer', 'order' => 'integer'];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }
}
