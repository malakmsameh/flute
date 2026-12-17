<?php

namespace App\Http\Controllers;

use App\Models\Certificate;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CertificateController extends Controller
{
    public function studentIndex(User $student): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $account->id === $student->id), 403, 'You can only access your own certificates.');
        $certificates = Certificate::whereHas('enrollment', fn ($q) => $q->where('user_id', $student->id))->with('enrollment.course:id,title')->get();

        return ApiResponse::success($certificates);
    }

    public function show(Certificate $certificate): JsonResponse
    {
        $account = AccountContext::account();
        $enrollment = $certificate->enrollment;
        $allowed = AccountContext::type() === 'admin'
            || (AccountContext::type() === 'student' && $account->id === $enrollment->user_id)
            || (AccountContext::type() === 'instructor' && $account->id === $enrollment->course->instructor_id);
        abort_unless($allowed, 403, 'You are not authorized to view this certificate.');

        return ApiResponse::success($certificate->load('enrollment.course:id,title'));
    }

    public function instructorIndex(Instructor $instructor): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $instructor->id), 403, 'You are not authorized to view these certificates.');
        $certificates = Certificate::whereHas('enrollment.course', fn ($q) => $q->where('instructor_id', $instructor->id))->with(['enrollment.user:id,name', 'enrollment.course:id,title'])->get();

        return ApiResponse::success($certificates);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless(in_array(AccountContext::type(), ['admin', 'instructor'], true), 403, 'Only administrators or instructors can issue certificates.');
        $validated = $request->validate(['enrollment_id' => ['required', 'integer', 'exists:enrollments,id']]);
        $enrollment = Enrollment::with('course')->findOrFail($validated['enrollment_id']);
        if (AccountContext::type() === 'instructor') {
            abort_unless(AccountContext::account()->id === $enrollment->course->instructor_id, 403, 'You can only issue certificates for your courses.');
        }
        abort_unless($enrollment->status === 'completed', 422, 'Certificates require a completed enrollment.');
        abort_if($enrollment->certificate()->exists(), 422, 'A certificate already exists for this enrollment.');
        $total = $enrollment->course->lessons()->count();
        $completed = $enrollment->progress()->where('is_completed', true)->count();
        abort_unless($total > 0 && $completed === $total, 422, 'The enrollment has not completed all course lessons.');
        $certificate = $enrollment->certificate()->create([
            'certificate_number' => 'CERT-'.Str::upper(Str::random(10)),
            'issued_at' => now(),
            'certificate_url' => null,
        ]);

        return ApiResponse::success($certificate, 'Certificate issued successfully.', 201);
    }
}
