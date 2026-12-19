<?php

use App\Models\Conversation;
use App\Support\ConversationAccess;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('conversations.{conversationId}', function ($account, int $conversationId): bool {
    $conversation = Conversation::with(['course', 'user'])->find($conversationId);
    return $conversation !== null && ConversationAccess::allows($account, $conversation);
});
