<?php

namespace App\Http\Controllers;

use App\Models\Instructor;
use App\Models\InstructorMeeting;
use App\Models\User;
use App\Notifications\PlatformNotification;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class InstructorMeetingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $instructor = $this->instructor();
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'month' => ['sometimes', 'date_format:Y-m'],
        ]);
        $query = InstructorMeeting::query()
            ->where('instructor_id', $instructor->id)
            ->where('status', 'scheduled')
            ->with('student:id,name,email')
            ->orderBy('scheduled_at')
            ->orderBy('id');
        if (isset($filters['month'])) {
            $month = Carbon::createFromFormat('Y-m', $filters['month']);
            $query->whereBetween('scheduled_at', [$month->copy()->startOfMonth(), $month->copy()->endOfMonth()]);
        }

        return ApiResponse::paginated($query->paginate($filters['per_page'] ?? 10));
    }

    public function students(Request $request): JsonResponse
    {
        $instructor = $this->instructor();
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $query = User::query()
            ->where('status', 'active')
            ->whereHas('enrollments', fn ($enrollments) => $enrollments
                ->whereIn('status', ['active', 'completed'])
                ->whereHas('course', fn ($courses) => $courses->where('instructor_id', $instructor->id)))
            ->orderBy('name');
        if (! empty($filters['search'])) {
            $query->where(function ($students) use ($filters) {
                $students->where('name', 'like', '%'.$filters['search'].'%')
                    ->orWhere('email', 'like', '%'.$filters['search'].'%');
            });
        }

        return ApiResponse::paginated($query->paginate($filters['per_page'] ?? 10));
    }

    public function store(Request $request): JsonResponse
    {
        $instructor = $this->instructor();
        $validated = $request->validate([
            'student_id' => ['required', 'integer', 'exists:users,id'],
            'title' => ['required', 'string', 'max:180'],
            'scheduled_at' => ['required', 'date', 'after:now'],
            'duration_minutes' => ['required', 'integer', 'min:15', 'max:180'],
        ]);
        $student = User::query()->whereKey($validated['student_id'])->where('status', 'active')->first();
        abort_if($student === null, 422, 'Choose an active student.');
        $isEnrolled = $student->enrollments()
            ->whereIn('status', ['active', 'completed'])
            ->whereHas('course', fn ($courses) => $courses->where('instructor_id', $instructor->id))
            ->exists();
        abort_unless($isEnrolled, 422, 'Meetings can only be scheduled with a student enrolled in one of your courses.');

        $meeting = DB::transaction(function () use ($instructor, $student, $validated) {
            Instructor::query()->whereKey($instructor->id)->lockForUpdate()->firstOrFail();
            $start = Carbon::parse($validated['scheduled_at']);
            $end = $start->copy()->addMinutes($validated['duration_minutes']);
            $checkFrom = $start->copy()->subMinutes(180);
            $conflicts = InstructorMeeting::query()
                ->where('instructor_id', $instructor->id)
                ->where('status', 'scheduled')
                ->where('scheduled_at', '<', $end)
                ->where('scheduled_at', '>', $checkFrom)
                ->get(['scheduled_at', 'duration_minutes']);
            $hasConflict = $conflicts->contains(fn (InstructorMeeting $meeting) =>
                $meeting->scheduled_at->lt($end)
                && $meeting->scheduled_at->copy()->addMinutes($meeting->duration_minutes)->gt($start));
            abort_if($hasConflict, 409, 'This time overlaps another scheduled meeting. Choose a different time.');

            return InstructorMeeting::query()->create([
                'instructor_id' => $instructor->id,
                'student_id' => $student->id,
                'title' => $validated['title'],
                'scheduled_at' => $start,
                'duration_minutes' => $validated['duration_minutes'],
                'meeting_url' => 'https://meet.jit.si/watter-'.$instructor->id.'-'.Str::lower(Str::random(18)),
                'status' => 'scheduled',
            ])->load('student:id,name,email');
        });

        $student->notify(new PlatformNotification([
            'type' => 'meeting_scheduled',
            'title' => ['ar' => 'تم تحديد اجتماع جديد', 'en' => 'A new meeting was scheduled'],
            'body' => ['ar' => $instructor->name.' حدّد اجتماعًا: '.$meeting->title, 'en' => $instructor->name.' scheduled: '.$meeting->title],
            'scheduled_at' => $meeting->scheduled_at->toISOString(),
            'url' => $meeting->meeting_url,
        ]));

        return ApiResponse::success($meeting, 'Online meeting scheduled.', 201);
    }

    public function cancel(InstructorMeeting $meeting): JsonResponse
    {
        $instructor = $this->instructor();
        abort_unless($meeting->instructor_id === $instructor->id, 404, 'Meeting not found.');
        abort_if($meeting->status !== 'scheduled', 409, 'Only scheduled meetings can be cancelled.');
        $meeting->update(['status' => 'cancelled']);
        $meeting->student->notify(new PlatformNotification([
            'type' => 'meeting_cancelled',
            'title' => ['ar' => 'تم إلغاء الاجتماع', 'en' => 'Meeting cancelled'],
            'body' => ['ar' => 'تم إلغاء الاجتماع: '.$meeting->title, 'en' => 'The meeting was cancelled: '.$meeting->title],
        ]));

        return ApiResponse::success($meeting->fresh('student:id,name,email'), 'Meeting cancelled.');
    }

    private function instructor(): Instructor
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'instructor' && $account instanceof Instructor, 403, 'Only instructors can manage meetings.');
        abort_unless($account->approval_status === 'approved' && $account->status === 'active', 403, 'Instructor account must be approved and active.');

        return $account;
    }
}
