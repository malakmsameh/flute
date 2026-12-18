<?php

namespace App\Http\Controllers;

use App\Support\Learning;
use App\Models\Lesson;
use App\Models\LessonMaterial;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class LessonMaterialController extends Controller
{
    public function index(Lesson $lesson): JsonResponse
    {
        Learning::authorize($lesson);

        return ApiResponse::success($lesson->materials()->orderBy('order')->get());
    }

    public function store(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeLessonManage($lesson);
        $formats = [
            'video' => ['mp4,webm', 'video/mp4,video/webm'],
            'audio' => ['mp3,wav', 'audio/mpeg,audio/wav,audio/x-wav'],
            'pdf' => ['pdf', 'application/pdf'],
            'image' => ['jpg,jpeg,png', 'image/jpeg,image/png'],
            'document' => ['txt', 'text/plain'],
        ];
        $request->validate(['material_type' => ['required', 'in:video,pdf,audio,document,image']]);
        [$extensions, $types] = $formats[$request->input('material_type')];
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'material_type' => ['required', 'in:video,pdf,audio,document,image'],
            'file' => ['required', 'file', 'max:51200', "extensions:$extensions", "mimetypes:$types"],
            'order' => ['sometimes', 'integer', 'min:0'],
        ]);
        $disk = 'local';
        $file = $validated['file'];
        $path = $file->store("lesson-materials/course-{$lesson->course_id}/lesson-{$lesson->id}", $disk);

        abort_unless($path, 500, 'File storage failed.');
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
        Learning::authorize($material->lesson);

        return ApiResponse::success($material);
    }

    public function download(LessonMaterial $material)
    {
        Learning::authorize($material->lesson);

        return Storage::disk($material->disk)->download($material->file_path, $material->original_filename);
    }

    public function update(Request $request, LessonMaterial $material): JsonResponse
    {
        $this->authorizeLessonManage($material->lesson);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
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
        abort_unless(Learning::manages($lesson->course), 403, 'You can only manage materials for your own courses.');
    }

    public function file(LessonMaterial $material)
    {
        Learning::authorize($material->lesson);
        $disk = Storage::disk($material->disk);
        abort_unless($disk->exists($material->file_path), 404);
        $inline = in_array($material->mime_type, ['video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav', 'audio/x-wav'], true);
        $response = response()->file($disk->path($material->file_path), [
            'Content-Type' => $material->mime_type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
        $response->headers->set('Cache-Control', 'private, no-store');

        return $response->setContentDisposition($inline ? 'inline' : 'attachment', basename($material->original_filename), 'resource');
    }
}
