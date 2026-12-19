<?php

namespace App\Support;

use App\Models\Conversation;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\User;

class ConversationAccess
{
    public static function canStart(User $student, Course $course): bool
    {
        return $student->status === 'active'
            && self::instructorIsAvailable($course)
            && self::hasEligibleEnrollment($student, $course);
    }

    public static function allows(mixed $account, Conversation $conversation): bool
    {
        $course = $conversation->course;
        if (! $course) {
            return false;
        }

        if ($account instanceof User) {
            return (int) $conversation->user_id === (int) $account->id
                && self::canStart($account, $course);
        }

        if ($account instanceof Instructor) {
            return $account->status === 'active'
                && $account->approval_status === 'approved'
                && (int) $conversation->instructor_id === (int) $account->id
                && (int) $course->instructor_id === (int) $account->id
                && $conversation->user && self::hasEligibleEnrollment($conversation->user, $course);
        }

        return false;
    }

    public static function hasEligibleEnrollment(User $student, Course $course): bool
    {
        if ($student->status !== 'active') {
            return false;
        }

        $enrollment = $course->enrollments()
            ->where('user_id', $student->id)
            ->whereIn('status', ['active', 'completed'])
            ->first();

        if (! $enrollment) {
            return false;
        }

        return (float) $enrollment->price_at_enrollment === 0.0
            || \App\Support\Learning::entitled($enrollment);
    }

    private static function instructorIsAvailable(Course $course): bool
    {
        $instructor = $course->instructor;

        return $instructor instanceof Instructor
            && $instructor->status === 'active'
            && $instructor->approval_status === 'approved';
    }
}
