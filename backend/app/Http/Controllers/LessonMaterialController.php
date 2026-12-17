<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonMaterial;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class LessonMaterialController extends Controller
{
    public function index(Lesson $lesson): JsonResponse
    {
        $this->authorizeLessonRead($lesson);

        return ApiResponse::success($lesson->materials()->orderBy('order')->get());
    }

    public function store(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeLessonManage($lesson);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'material_type' => ['required', 'in:video,pdf,audio,document,image'],
            'file' => ['required', 'file', 'max:51200', 'mimetypes:video/*,application/pdf,audio/*,image/*,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'],
            'order' => ['sometimes', 'integer', 'min:0'],
        ]);
        $disk = 'local';
        $file = $validated['file'];
        $path = $file->store("lesson-materials/course-{$lesson->course_id}/lesson-{$lesson->id}", $disk);

        $material = $lesson->materials()->create([
            'title' => $validated['title'],
            'material_type' => $validated['material_type'],
            'disk' => $disk,
            'file_path' => $path,
            'original_filename' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'order' => $validated['order'] ?? 0,
        ]);

        return ApiResponse::success($material, 'Material uploaded successfully.', 201);
    }

    public function show(LessonMaterial $material): JsonResponse
    {
        $this->authorizeLessonRead($material->lesson);

        return ApiResponse::success($material);
    }

    public function download(LessonMaterial $material)
    {
        $this->authorizeLessonRead($material->lesson);

        return Storage::disk($material->disk)->download($material->file_path, $material->original_filename);
    }

    public function update(Request $request, LessonMaterial $material): JsonResponse
    {
        $this->authorizeLessonManage($material->lesson);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'material_type' => ['sometimes', 'in:video,pdf,audio,document,image'],
            'order' => ['sometimes', 'integer', 'min:0'],
        ]);
        $material->update($validated);

        return ApiResponse::success($material->fresh(), 'Material updated successfully.');
    }

    public function destroy(LessonMaterial $material): JsonResponse
    {
        $this->authorizeLessonManage($material->lesson);
        Storage::disk($material->disk)->delete($material->file_path);
        $material->delete();

        return ApiResponse::success(null, 'Material deleted successfully.');
    }

    private function authorizeLessonManage(Lesson $lesson): void
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $lesson->course->instructor_id), 403, 'You can only manage materials for your own courses.');
    }

    private function authorizeLessonRead(Lesson $lesson): void
    {
        $account = AccountContext::account();
        $accountType = AccountContext::type();

        if ($accountType === 'admin') {
            return;
        }

        if ($accountType === 'instructor' && $account->id === $lesson->course->instructor_id) {
            return;
        }

        if ($accountType === 'student'
            && $lesson->course->status === 'published'
            && $lesson->status === 'published'
        ) {
            $enrolled = Enrollment::where('user_id', $account->id)
                ->where('course_id', $lesson->course_id)
                ->whereIn('status', ['active', 'completed'])
                ->exists();

            if ($enrolled) {
                return;
            }
        }

        abort(404, 'Resource not found.');
    }
}
