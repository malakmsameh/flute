<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $account = AccountContext::account();
        abort_if($account === null, 401, 'Unauthenticated.');
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $query = Conversation::query()->with(['user:id,name,profile_image', 'instructor:id,name,profile_image']);
        if (AccountContext::type() === 'student') {
            $query->where('user_id', $account->id);
        } elseif (AccountContext::type() === 'instructor') {
            $query->where('instructor_id', $account->id);
        } else {
            abort(403, 'Administrators cannot participate in conversations.');
        }

        return ApiResponse::paginated($query->latest()->paginate($filters['per_page'] ?? 10));
    }

    public function store(Request $request): JsonResponse
    {
        $account = AccountContext::account();
        $validated = $request->validate(['instructor_id' => ['required', 'integer', 'exists:instructors,id']]);
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can create conversations.');
        $conversation = Conversation::firstOrCreate([
            'user_id' => $account->id,
            'instructor_id' => $validated['instructor_id'],
        ]);

        return ApiResponse::success($conversation->load(['user:id,name', 'instructor:id,name']), 'Conversation retrieved successfully.', 200);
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
        $conversation->messages()->where('sender_type', '!=', get_class(AccountContext::account()))->update(['is_read' => true]);

        return ApiResponse::paginated($conversation->messages()->latest()->paginate($filters['per_page'] ?? 10));
    }

    public function sendMessage(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeParticipant($conversation);
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:5000'],
            'attachment' => ['nullable', 'file', 'max:10240', 'mimetypes:image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,audio/*,video/*'],
        ]);
        $attachmentUrl = null;
        if ($request->hasFile('attachment')) {
            $attachmentUrl = $request->file('attachment')->store('message-attachments', 'public');
        }
        $account = AccountContext::account();
        $message = $conversation->messages()->create([
            'sender_type' => get_class($account),
            'sender_id' => $account->id,
            'message' => $validated['message'],
            'attachment_url' => $attachmentUrl,
            'is_read' => false,
        ]);

        return ApiResponse::success($message, 'Message sent successfully.', 201);
    }

    public function destroyMessage(Message $message): JsonResponse
    {
        $conversation = $message->conversation;
        $this->authorizeParticipant($conversation);
        $account = AccountContext::account();
        abort_unless($message->sender_type === get_class($account) && (int) $message->sender_id === $account->id, 403, 'You can only delete your own messages.');
        $message->delete();

        return ApiResponse::success(null, 'Message deleted successfully.');
    }

    private function authorizeParticipant(Conversation $conversation): void
    {
        $account = AccountContext::account();
        $allowed = $account && (
            (AccountContext::type() === 'student' && $conversation->user_id === $account->id)
            || (AccountContext::type() === 'instructor' && $conversation->instructor_id === $account->id)
        );
        abort_unless($allowed, 403, 'Only conversation participants can access this conversation.');
    }
}
