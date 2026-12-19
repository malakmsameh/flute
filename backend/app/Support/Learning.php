<?php

namespace App\Support;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;

class Learning
{
    public const PREVIEWS = 3;

    public static function manages(Course $course): bool
    {
        return AccountContext::type() === 'admin'
            || (AccountContext::type() === 'instructor' && AccountContext::account()->id === $course->instructor_id);
    }

    public static function entitled(Enrollment $enrollment): bool
    {
        return in_array($enrollment->status, ['active', 'completed'], true)
            && (float) $enrollment->price_at_enrollment > 0
            && $enrollment->payments()
                ->where('status', 'completed')->whereNotNull('paid_at')
                ->where('amount', $enrollment->price_at_enrollment)
                ->where('currency', $enrollment->currency)
                ->where(fn ($q) => $q->where('transaction_id', '!=', '')->orWhere('gateway_reference', '!=', ''))
                ->exists();
    }

    public static function published(Course $course)
    {
        return $course->lessons()->where('status', 'published')->orderBy('order')->orderBy('id');
    }

    public static function overview(Course $course): array
    {
        $account = AccountContext::requireAccount();
        abort_unless($account->status === 'active', 403);
        $manage = self::manages($course);
        abort_unless($manage || $course->status === 'published', 404);
        $enrollment = AccountContext::type() === 'student'
            ? $course->enrollments()->where('user_id', AccountContext::account()->id)->first() : null;
        $access = $enrollment && self::entitled($enrollment);
        $done = $enrollment ? $enrollment->progress()->where('is_completed', true)->pluck('lesson_id')->flip() : collect();
        $lessons = self::published($course)->get(['id', 'title', 'order', 'content_type', 'duration'])
            ->map(fn ($lesson, $i) => [
                ...$lesson->toArray(),
                'preview' => $i < self::PREVIEWS,
                'locked' => ! ($manage || $access || $i < self::PREVIEWS),
                'completed' => $done->has($lesson->id),
            ]);
        $total = $lessons->count();
        $count = $lessons->where('completed', true)->count();
        $available = $lessons->where('locked', false);

        return [
            'course' => [
                'id' => $course->id,
                'title' => $course->localizedTitle('ar'),
            ],
            'can_manage' => $manage,
            'role' => AccountContext::type(),
            'has_access' => $access || $manage,
            'enrollment_id' => $enrollment?->id,
            'lessons' => $lessons,
            'resume_id' => $available->firstWhere('completed', false)['id'] ?? $available->last()['id'] ?? null,
            'completed_lessons' => $count,
            'total_lessons' => $total,
            'completion_percentage' => $total ? round($count * 100 / $total, 2) : 0,
        ];
    }

    public static function authorize(Lesson $lesson): array
    {
        $overview = self::overview($lesson->course);
        $item = $overview['lessons']->firstWhere('id', $lesson->id);
        abort_unless($overview['can_manage'] || ($item && ! $item['locked']), 404);

        return $overview;
    }
}
