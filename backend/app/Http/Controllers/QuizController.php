<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use App\Models\Quiz;
use App\Notifications\PlatformNotification;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use App\Support\QuizAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuizController extends Controller
{
    public function index(Request $request, Lesson $lesson): JsonResponse
    {
        $query = $lesson->quizzes()->withCount('questions')->orderBy('id');
        if (AccountContext::type() === 'student') {
            QuizAccess::enrolled($lesson);
            $query->where('status', 'published');
        } else {
            QuizAccess::manage($lesson);

            if (AccountContext::type() === 'instructor') {
                $filters = $request->validate([
                    'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
                    'page' => ['sometimes', 'integer', 'min:1'],
                ]);

                return ApiResponse::paginated($query->paginate($filters['per_page'] ?? 10));
            }
        }

        return ApiResponse::success($query->get());
    }

    public function store(Request $request, Lesson $lesson): JsonResponse
    {
        QuizAccess::manage($lesson);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'passing_score' => ['required', 'integer', 'min:0', 'max:100'],
            'total_marks' => ['required', 'integer', 'min:1'],
            'time_limit' => ['nullable', 'integer', 'min:1', 'max:525600'],
            'max_attempts' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'status' => ['sometimes', 'in:draft,archived'],
        ]);
        $validated['generated_by_ai'] = false;
        $quiz = $lesson->quizzes()->create($validated)->refresh();

        return ApiResponse::success($quiz, 'Quiz created successfully.', 201);
    }

    public function show(Quiz $quiz): JsonResponse
    {
        QuizAccess::read($quiz);

        if (AccountContext::type() !== 'student') {
            return ApiResponse::success($quiz->load(['questions.options']));
        }

        return ApiResponse::success($quiz->withoutRelations()->toArray() + ['questions' => QuizAccess::questions($quiz)]);
    }

    public function update(Request $request, Quiz $quiz): JsonResponse
    {
        QuizAccess::manage($quiz->lesson);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'passing_score' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'total_marks' => ['sometimes', 'integer', 'min:1'],
            'time_limit' => ['nullable', 'integer', 'min:1', 'max:525600'],
            'max_attempts' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        abort_if($quiz->attempts()->exists() && array_diff_key($validated, ['status' => true]), 409, __('quiz.locked'));
        $wasPublished = $quiz->status === 'published';
        $quiz->fill($validated);
        if ($quiz->status === 'published') {
            $quiz->checkReady();
        }
        $quiz->save();

        if (! $wasPublished && $quiz->status === 'published') {
            $this->notifyEnrolledStudents($quiz);
        }

        return ApiResponse::success($quiz->fresh(), 'Quiz updated successfully.');
    }

    public function destroy(Quiz $quiz): JsonResponse
    {
        QuizAccess::manage($quiz->lesson);
        abort_if($quiz->attempts()->exists(), 409, 'Quizzes with attempts cannot be deleted.');
        $quiz->delete();

        return ApiResponse::success(null, 'Quiz deleted successfully.');
    }

    public function publish(Quiz $quiz): JsonResponse
    {
        QuizAccess::manage($quiz->lesson);
        $quiz->checkReady();
        $wasPublished = $quiz->status === 'published';
        $quiz->update(['status' => 'published']);
        if (! $wasPublished) {
            $this->notifyEnrolledStudents($quiz);
        }

        return ApiResponse::success($quiz->fresh(), 'Quiz published successfully.');
    }

    public function archive(Quiz $quiz): JsonResponse
    {
        QuizAccess::manage($quiz->lesson);
        $quiz->update(['status' => 'archived']);

        return ApiResponse::success($quiz->fresh(), 'Quiz archived successfully.');
    }

    private function notifyEnrolledStudents(Quiz $quiz): void
    {
        $quiz->loadMissing('lesson.course.instructor');
        $course = $quiz->lesson->course;
        $instructorName = $course->instructor->name;
        $students = $course->enrollments()->with('user')->whereIn('status', ['active', 'completed'])->get()->pluck('user')->filter();

        foreach ($students as $student) {
            $student->notify(new PlatformNotification([
                'type' => 'quiz_published',
                'title' => ['ar' => 'اختبار جديد متاح', 'en' => 'A new quiz is available'],
                'body' => ['ar' => $instructorName.' أضاف اختبارًا: '.$quiz->title, 'en' => $instructorName.' added a quiz: '.$quiz->title],
                'url' => '/student/quizzes/'.$quiz->id,
            ]));
        }
    }
}
