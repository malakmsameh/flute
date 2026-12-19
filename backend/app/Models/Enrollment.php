<?php

namespace App\Models;

use App\Support\Learning;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class Enrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'course_id', 'price_at_enrollment', 'currency',
        'enrolled_at', 'completed_at', 'status',
    ];

    protected function casts(): array
    {
        return [
            'price_at_enrollment' => 'decimal:2',
            'enrolled_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function progress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }

    public function commission(): HasOne
    {
        return $this->hasOne(Commission::class);
    }

    public function review(): HasOne
    {
        return $this->hasOne(Review::class);
    }

    public function instructorReview(): HasOne
    {
        return $this->hasOne(InstructorReview::class);
    }

    public function certificate(): HasOne
    {
        return $this->hasOne(Certificate::class);
    }

    // Only published lessons and quizzes are required for a certificate.
    public function meetsCertificateRequirements(): bool
    {
        if (! in_array($this->status, ['active', 'completed'], true)
            || $this->user->status !== 'active' || $this->course->status !== 'published') {
            return false;
        }

        if ((float) $this->price_at_enrollment !== 0.0 && ! Learning::entitled($this)) {
            return false;
        }

        $lessonIds = Learning::published($this->course)->pluck('id');
        if ($lessonIds->isEmpty() || $this->progress()->whereIn('lesson_id', $lessonIds)
            ->where('is_completed', true)->count() !== $lessonIds->count()) {
            return false;
        }

        $quizzes = Quiz::whereIn('lesson_id', $lessonIds)->where('status', 'published')->get();
        foreach ($quizzes as $quiz) {
            $passed = false;
            $attempts = $quiz->attempts()->where('user_id', $this->user_id)
                ->where('status', 'graded')->whereNotNull('score')->whereNotNull('submitted_at')->get();
            foreach ($attempts as $attempt) {
                if ($attempt->summary()['passed'] === true) {
                    $passed = true;
                    break;
                }
            }
            if (! $passed) {
                return false;
            }
        }

        return true;
    }

    public function markCompletedIfEligible(): void
    {
        if ($this->meetsCertificateRequirements()) {
            self::whereKey($this->id)->where('status', 'active')->update([
                'status' => 'completed',
                'completed_at' => $this->completed_at ?? now(),
            ]);
        }
    }

    public function issueCertificate(): ?Certificate
    {
        // Lock the enrollment so simultaneous requests cannot issue two certificates.
        return DB::transaction(function () {
            if (DB::connection()->getDriverName() === 'sqlite') {
                DB::table('enrollments')->where('id', $this->id)->update(['id' => DB::raw('id')]);
            }
            $enrollment = self::lockForUpdate()->findOrFail($this->id);
            $certificate = $enrollment->certificate()->first();
            if ($certificate) {
                return $certificate;
            }
            if (! $enrollment->meetsCertificateRequirements()) {
                return null;
            }

            $enrollment->update([
                'status' => 'completed',
                'completed_at' => $enrollment->completed_at ?? now(),
            ]);

            return $enrollment->certificate()->create([
                'certificate_number' => 'CERT-'.Str::upper((string) Str::uuid()),
                'issued_at' => now(),
            ]);
        }, 3);
    }
}
