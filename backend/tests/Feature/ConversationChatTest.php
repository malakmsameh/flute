<?php

namespace Tests\Feature;

use App\Events\MessageSent;
use App\Models\Conversation;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Payment;
use App\Models\User;
use App\Support\ConversationAccess;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class ConversationChatTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_and_students_without_eligible_enrollment_cannot_start_chat(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create(['instructor_id' => $instructor->id, 'status' => 'published']);

        $this->getJson('/api/v1/conversations')->assertUnauthorized();
        $this->postJson("/api/v1/courses/{$course->id}/conversation")->assertUnauthorized();

        $student = User::factory()->create();
        $this->actingAs($student, 'web')
            ->postJson("/api/v1/courses/{$course->id}/conversation")
            ->assertForbidden();
    }

    public function test_active_enrollment_opens_one_course_conversation_and_persists_messages(): void
    {
        [$student, $instructor, $course] = $this->eligibleCourse();
        Event::fake([MessageSent::class]);

        $first = $this->actingAs($student, 'web')
            ->postJson("/api/v1/courses/{$course->id}/conversation")
            ->assertOk()
            ->assertJsonPath('data.course_id', $course->id)
            ->json('data');
        $second = $this->postJson("/api/v1/courses/{$course->id}/conversation")
            ->assertOk()
            ->json('data');

        $this->assertSame($first['id'], $second['id']);
        $this->assertDatabaseCount('conversations', 1);

        $saved = $this->postJson("/api/v1/conversations/{$first['id']}/messages", [
            'message' => '  Hello, can you help me practise?  ',
            'sender_id' => $instructor->id,
        ])->assertCreated()->json('data');

        $this->assertSame($student->id, $saved['sender_id']);
        $this->assertSame('Hello, can you help me practise?', $saved['message']);
        $this->assertDatabaseHas('messages', ['id' => $saved['id'], 'conversation_id' => $first['id']]);
        Event::assertDispatched(MessageSent::class, fn (MessageSent $event) => $event->message->id === $saved['id']);

        $this->loginAs($instructor, 'instructor')
            ->getJson('/api/v1/conversations')
            ->assertOk()
            ->assertJsonPath('data.0.id', $first['id']);

        $event = new MessageSent(\App\Models\Message::findOrFail($saved['id']));
        $this->assertSame('private-conversations.'.$first['id'], $event->broadcastOn()[0]->name);
        $this->assertSame($saved['id'], $event->broadcastWith()['id']);

        $this->getJson("/api/v1/conversations/{$first['id']}/messages?per_page=10")
            ->assertOk()
            ->assertJsonPath('data.0.id', $saved['id']);
    }

    public function test_ineligible_enrollment_states_and_unverified_paid_enrollments_are_denied(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create(['instructor_id' => $instructor->id, 'status' => 'published', 'price' => 29.99]);
        $student = User::factory()->create();
        Enrollment::factory()->create([
            'user_id' => $student->id,
            'course_id' => $course->id,
            'price_at_enrollment' => 29.99,
            'status' => 'active',
        ]);

        $this->actingAs($student, 'web')
            ->postJson("/api/v1/courses/{$course->id}/conversation")
            ->assertForbidden();

        Payment::create([
            'enrollment_id' => $course->enrollments()->first()->id,
            'amount' => 29.99,
            'currency' => 'USD',
            'payment_method' => 'card',
            'transaction_id' => 'verified-chat-payment',
            'gateway_reference' => null,
            'status' => 'completed',
            'paid_at' => now(),
        ]);

        $this->postJson("/api/v1/courses/{$course->id}/conversation")
            ->assertOk();

        $course->enrollments()->first()->update(['status' => 'refunded']);
        $this->postJson("/api/v1/courses/{$course->id}/conversation")
            ->assertForbidden();
    }

    public function test_only_enrolled_student_and_assigned_instructor_can_read_or_send_messages(): void
    {
        [$student, $instructor, , $conversation] = $this->eligibleConversation();
        $this->assertTrue(ConversationAccess::allows($student, $conversation));
        $channelHandler = Broadcast::getChannels()->get('conversations.{conversationId}');
        $this->assertNotNull($channelHandler);
        $this->assertTrue($channelHandler($student, $conversation->id));
        $otherStudent = User::factory()->create();
        $otherInstructor = Instructor::factory()->approved()->create();

        $this->loginAs($otherStudent, 'web')
            ->getJson("/api/v1/conversations/{$conversation->id}/messages")
            ->assertForbidden();

        $this->loginAs($otherInstructor, 'instructor')
            ->postJson("/api/v1/conversations/{$conversation->id}/messages", ['message' => 'No'])
            ->assertForbidden();

        Event::fake([MessageSent::class]);
        $this->loginAs($instructor, 'instructor')
            ->postJson("/api/v1/conversations/{$conversation->id}/messages", ['message' => 'Practise slowly.'])
            ->assertCreated()
            ->assertJsonPath('data.sender_id', $instructor->id);
    }

    public function test_private_channel_allows_only_eligible_conversation_participants(): void
    {
        [$student, $instructor, , $conversation] = $this->eligibleConversation();
        $otherStudent = User::factory()->create();
        $channel = "private-conversations.{$conversation->id}";
        $body = ['socket_id' => '123.456', 'channel_name' => $channel];

        $this->postJson('/broadcasting/auth', $body)->assertUnauthorized();
        $this->loginAs($student, 'web')->postJson('/broadcasting/auth', $body)->assertOk();
        $this->loginAs($instructor, 'instructor')->postJson('/broadcasting/auth', $body)->assertOk();
        $this->loginAs($otherStudent, 'web')->postJson('/broadcasting/auth', $body)->assertForbidden();
    }

    private function eligibleCourse(): array
    {
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'status' => 'published',
            'price' => 0,
        ]);
        $student = User::factory()->create();
        Enrollment::factory()->create([
            'user_id' => $student->id,
            'course_id' => $course->id,
            'price_at_enrollment' => 0,
            'status' => 'active',
        ]);

        return [$student, $instructor, $course];
    }

    private function loginAs(User|Instructor $account, string $guard): self
    {
        foreach (['web', 'instructor', 'admin'] as $sessionGuard) {
            Auth::guard($sessionGuard)->logout();
        }

        return $this->actingAs($account, $guard);
    }

    private function eligibleConversation(): array
    {
        [$student, $instructor, $course] = $this->eligibleCourse();
        $conversation = Conversation::create([
            'course_id' => $course->id,
            'user_id' => $student->id,
            'instructor_id' => $instructor->id,
        ]);

        return [$student, $instructor, $course, $conversation];
    }
}
