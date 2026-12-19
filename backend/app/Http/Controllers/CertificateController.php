<?php

namespace App\Http\Controllers;

use App\Models\Certificate;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\User;
use App\Notifications\PlatformNotification;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class CertificateController extends Controller
{
    private function activeAccount()
    {
        $account = AccountContext::requireAccount();
        abort_unless($account->status === 'active', 403);

        return $account;
    }

    private function authorizeOwner(Certificate $certificate): void
    {
        $account = $this->activeAccount();
        abort_unless(AccountContext::type() === 'admin'
            || (AccountContext::type() === 'student' && $account->id === $certificate->enrollment->user_id),
            403, 'You are not authorized to view this certificate.');
    }

    public function studentIndex(User $student): JsonResponse
    {
        $account = $this->activeAccount();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $account->id === $student->id), 403, 'You can only access your own certificates.');
        $certificates = Certificate::whereHas('enrollment', fn ($q) => $q->where('user_id', $student->id))
            ->with('enrollment.course:id,title')->latest('issued_at')->get();

        return ApiResponse::success($certificates);
    }

    public function show(Certificate $certificate): JsonResponse
    {
        $this->authorizeOwner($certificate);

        return ApiResponse::success($certificate->load('enrollment.course:id,title'));
    }

    public function instructorIndex(Instructor $instructor): JsonResponse
    {
        $account = $this->activeAccount();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor'
            && $account->id === $instructor->id && $account->approval_status === 'approved'), 403, 'You are not authorized to view these certificates.');
        $certificates = Certificate::whereHas('enrollment.course', fn ($q) => $q->where('instructor_id', $instructor->id))
            ->with(['enrollment.user:id,name', 'enrollment.course:id,title'])->get();

        return ApiResponse::success($certificates);
    }

    public function store(Request $request): JsonResponse
    {
        $account = $this->activeAccount();
        $validated = $request->validate(['enrollment_id' => ['required', 'integer']]);
        $enrollment = Enrollment::with('course')->findOrFail($validated['enrollment_id']);
        $allowed = AccountContext::type() === 'instructor' && $account->approval_status === 'approved'
            && $account->id === $enrollment->course->instructor_id;
        abort_unless($allowed, 403, 'You cannot issue a certificate for this enrollment.');

        // A retry returns the existing certificate, never a second one.
        $certificate = $enrollment->issueCertificate();
        abort_unless($certificate, 422, 'Complete all required lessons and pass every published quiz first.');
        if ($certificate->wasRecentlyCreated) {
            $enrollment->user->notify(new PlatformNotification([
                'type' => 'certificate_issued',
                'title' => ['ar' => 'شهادتك جاهزة', 'en' => 'Your certificate is ready'],
                'body' => ['ar' => 'أصدر المدرّس شهادة إتمام دورة '.$enrollment->course->title, 'en' => 'Your instructor issued your certificate for '.$enrollment->course->title],
                'url' => '/student/certificates',
            ]));
        }

        return ApiResponse::success($certificate, 'Certificate available.', $certificate->wasRecentlyCreated ? 201 : 200);
    }

    public function document(Request $request, Certificate $certificate): Response
    {
        $this->authorizeOwner($certificate);
        $certificate->load('enrollment.user', 'enrollment.course.instructor');
        $locale = $request->query('lang', app()->getLocale());
        $arabic = $locale === 'ar';
        $response = response()->view('certificates.document', compact('certificate', 'arabic'))
            ->header('Cache-Control', 'private, no-store')
            ->header('X-Content-Type-Options', 'nosniff')
            ->header('X-Frame-Options', 'DENY');
        if ($request->boolean('download')) {
            $response->header('Content-Disposition', 'attachment; filename="certificate-'.$certificate->id.'.html"');
        }

        return $response;
    }

    public function verify(string $certificateNumber): JsonResponse
    {
        $certificate = Certificate::where('certificate_number', $certificateNumber)->firstOrFail();
        $enrollment = $certificate->enrollment;

        // Public verification contains no student identity or private document.
        return ApiResponse::success([
            'valid' => true,
            'certificate_number' => $certificate->certificate_number,
            'course_title' => $enrollment->course->title,
            'completed_at' => $enrollment->completed_at ?? $certificate->issued_at,
            'issued_at' => $certificate->issued_at,
        ]);
    }
}
