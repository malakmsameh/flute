<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\InstructorMeeting;
use App\Models\LessonProgress;
use App\Models\Review;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;

class InstructorDashboardController extends Controller
{
    public function show(): JsonResponse
    {
        $instructor = AccountContext::account();
        abort_unless(AccountContext::type() === 'instructor' && $instructor instanceof Instructor, 403, 'Only instructors can view their dashboard summary.');
        abort_unless($instructor->approval_status === 'approved' && $instructor->status === 'active', 403, 'Instructor account must be approved and active.');

        $courses = Course::query()->where('instructor_id', $instructor->id);
        $courseIds = (clone $courses)->select('id');
        $enrollments = Enrollment::query()->whereIn('course_id', $courseIds);
        $activeLearners = (clone $enrollments)->whereIn('status', ['active', 'completed'])->distinct('user_id')->count('user_id');
        $enrollmentCount = (clone $enrollments)->count();
        $expectedLessonProgress = Enrollment::query()
            ->whereIn('enrollments.course_id', $courseIds)
            ->whereIn('enrollments.status', ['active', 'completed'])
            ->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->leftJoin('lessons', 'lessons.course_id', '=', 'courses.id')
            ->count('lessons.id');
        $completedLessonProgress = LessonProgress::query()
            ->where('is_completed', true)
            ->whereHas('enrollment', fn ($query) => $query->whereIn('status', ['active', 'completed']))
            ->whereHas('lesson.course', fn ($query) => $query->where('instructor_id', $instructor->id))
            ->count();
        $averageRating = Review::query()
            ->whereHas('enrollment.course', fn ($query) => $query->where('instructor_id', $instructor->id))
            ->avg('rating');

        $firstDay = CarbonImmutable::today()->subDays(6);
        $dailyEnrollments = Enrollment::query()
            ->whereIn('course_id', $courseIds)
            ->whereDate('enrolled_at', '>=', $firstDay->toDateString())
            ->whereNotNull('enrolled_at')
            ->get(['enrolled_at'])
            ->groupBy(fn (Enrollment $enrollment) => $enrollment->enrolled_at->toDateString());
        $enrollmentTrend = collect(range(0, 6))->map(function (int $offset) use ($firstDay, $dailyEnrollments) {
            $date = $firstDay->addDays($offset);

            return ['date' => $date->toDateString(), 'count' => $dailyEnrollments->get($date->toDateString(), collect())->count()];
        })->values();

        return ApiResponse::success([
            'courses' => [
                'total' => (clone $courses)->count(),
                'published' => (clone $courses)->where('status', 'published')->count(),
                'drafts' => (clone $courses)->where('status', 'draft')->count(),
            ],
            'active_learners' => $activeLearners,
            'course_completion' => $expectedLessonProgress > 0 ? min(100, (int) round($completedLessonProgress / $expectedLessonProgress * 100)) : 0,
            'average_rating' => $averageRating === null ? null : round((float) $averageRating, 1),
            'upcoming_meetings' => InstructorMeeting::query()->where('instructor_id', $instructor->id)->where('status', 'scheduled')->where('scheduled_at', '>=', now())->count(),
            'enrollments_last_7_days' => $enrollmentTrend,
            'enrollment_count' => $enrollmentCount,
        ]);
    }
}
