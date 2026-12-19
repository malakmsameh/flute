<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Message;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use App\Support\ConversationAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $account = AccountContext::requireAccount();
        abort_unless($account->status === 'active', 403, 'Your account is inactive.');
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $query = Conversation::query()
            ->whereNotNull('course_id')
            ->with(['user:id,name,profile_image,status', 'instructor:id,name,profile_image', 'course:id,instructor_id,title,title_ar,title_en,source_locale,translation_status']);
        if ($account instanceof User) {
            $query->where('user_id', $account->id);
        } elseif ($account instanceof Instructor) {
            abort_unless($account->approval_status === 'approved', 403, 'Instructor account must be approved.');
            $query->where('instructor_id', $account->id);
        } else {
            abort(403, 'Administrators cannot participate in conversations.');
        }

        $query->whereHas('course.enrollments', function ($enrollment) {
            $enrollment->whereColumn('enrollments.user_id', 'conversations.user_id')
                ->whereIn('enrollments.status', ['active', 'completed'])
                ->whereHas('user', fn ($user) => $user->where('status', 'active'))
                ->where(function ($eligible) {
                    $eligible->where('enrollments.price_at_enrollment', 0)
                        ->orWhereHas('payments', function ($payment) {
                            $payment->where('payments.status', 'completed')
                                ->whereNotNull('payments.paid_at')
                                ->whereColumn('payments.amount', 'enrollments.price_at_enrollment')
                                ->whereColumn('payments.currency', 'enrollments.currency')
                                ->where(fn ($reference) => $reference
                                    ->where('payments.transaction_id', '!=', '')
                                    ->orWhere('payments.gateway_reference', '!=', ''));
                        });
                });
        });

        $page = $query->latest('updated_at')->paginate($filters['per_page'] ?? 10);
        $page->setCollection($page->getCollection()->filter(
            fn (Conversation $conversation) => ConversationAccess::allows($account, $conversation)
        )->values());

        return ApiResponse::paginated($page);
    }

    public function store(Course $course): JsonResponse
    {
        $student = AccountContext::requireAccount();
        abort_unless($student instanceof User, 403, 'Only students can start a course conversation.');
        abort_unless(ConversationAccess::canStart($student, $course), 403, 'An eligible enrollment is required to message this instructor.');
        $conversation = Conversation::firstOrCreate([
            'course_id' => $course->id,
            'user_id' => $student->id,
        ], [
            'instructor_id' => $course->instructor_id,
        ]);

        return ApiResponse::success(
            $conversation->load(['user:id,name,profile_image,status', 'instructor:id,name,profile_image', 'course:id,instructor_id,title,title_ar,title_en,source_locale,translation_status']),
            'Course conversation retrieved successfully.'
        );
    }

    public function show(Conversation $conversation): JsonResponse
    {
        $this->authorizeParticipant($conversation);

        return ApiResponse::success($conversation->load(['user:id,name,profile_image', 'instructor:id,name,profile_image']));
    }

    public function messages(Conversation $conversation, Request $request): JsonResponse
    {
        $this->authorizeParticipant($conversation);
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $account = AccountContext::requireAccount();
        $conversation->messages()->where('sender_type', '!=', get_class($account))->update(['is_read' => true]);

        return ApiResponse::paginated($conversation->messages()->latest()->paginate($filters['per_page'] ?? 10));
    }

    public function sendMessage(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeParticipant($conversation);
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:5000'],
            'attachment' => ['nullable', 'file', 'max:10240', 'mimetypes:image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,audio/*,video/*'],
        ]);
        $attachmentUrl = $request->hasFile('attachment')
            ? $request->file('attachment')->store('message-attachments', 'public')
            : null;
        $account = AccountContext::requireAccount();
        $message = $conversation->messages()->create([
            'sender_type' => get_class($account),
            'sender_id' => $account->id,
            'message' => trim($validated['message']),
            'attachment_url' => $attachmentUrl,
            'is_read' => false,
        ]);
        \App\Events\MessageSent::dispatch($message);

        return ApiResponse::success($message, 'Message sent successfully.', 201);
    }

    public function destroyMessage(Message $message): JsonResponse
    {
        $conversation = $message->conversation;
        $this->authorizeParticipant($conversation);
        $account = AccountContext::requireAccount();
        abort_unless($message->sender_type === get_class($account) && (int) $message->sender_id === $account->id, 403, 'You can only delete your own messages.');
        $message->delete();

        return ApiResponse::success(null, 'Message deleted successfully.');
    }

    private function authorizeParticipant(Conversation $conversation): void
    {
        $account = AccountContext::requireAccount();
        abort_unless(ConversationAccess::allows($account, $conversation), 403, 'Only eligible course participants can access this conversation.');
    }
}
