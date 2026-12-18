<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LearningTest extends TestCase
{
    use RefreshDatabase;

    public function test_preview_payment_progress_and_resume(): void
    {
        $course = Course::factory()->create(['status' => 'published']);
        foreach ([30, 10, 20, 25, 1] as $order) {
            $lessons[$order] = Lesson::factory()->create([
                'course_id' => $course->id, 'order' => $order,
                'status' => $order === 1 ? 'draft' : 'published', 'content' => "private-$order",
            ]);
        }
        $base = "/api/v1/courses/$course->id";
        $premium = '/api/v1/lessons/'.$lessons[30]->id;
        $student = User::factory()->create();
        $this->getJson("$base/learning")->assertUnauthorized();
        $this->getJson('/api/v1/lessons/'.$lessons[10]->id)->assertUnauthorized();
        $this->postJson('/api/v1/auth/student/login', ['email' => $student->email, 'password' => 'password'])->assertOk();
        $this->getJson('/api/v1/lessons/'.$lessons[25]->id)->assertOk();
        $this->getJson("$base/lessons")->assertOk()->assertJsonPath('data.0.order', 10)->assertDontSee('private-30');
        $this->getJson('/api/v1/lessons/'.$lessons[20]->id)->assertOk()->assertDontSee('private-30');
        $this->getJson('/api/v1/lessons/'.$lessons[1]->id)->assertNotFound();
        $this->getJson($premium)->assertNotFound();
        $enrollment = Enrollment::factory()->create(['course_id' => $course->id, 'user_id' => $student->id,
            'price_at_enrollment' => 30, 'status' => 'active']);
        $url = "/api/v1/enrollments/$enrollment->id/progress";
        $payload = ['lesson_id' => $lessons[10]->id, 'is_completed' => true];
        $this->actingAs($student)->getJson($premium)->assertNotFound();
        $this->putJson($url, ['lesson_id' => $lessons[30]->id, 'is_completed' => true])->assertForbidden();
        $this->postJson("$base/learning/progress", $payload)->assertOk();
        $payment = Payment::factory()->create(['enrollment_id' => $enrollment->id, 'amount' => 30,
            'status' => 'completed', 'paid_at' => now()]);
        $this->getJson($premium)->assertOk()->assertSee('private-30');
        $this->putJson($url, ['lesson_id' => $lessons[1]->id])->assertUnprocessable();
        $this->putJson($url, $payload)->assertOk();
        $this->putJson($url, $payload)->assertOk();
        $this->getJson($url)->assertJsonPath('data.completed_lessons', 1)->assertJsonPath('data.completion_percentage', 25);
        $this->getJson("$base/learning")->assertJsonPath('data.resume_id', $lessons[20]->id);
        $payment->update(['status' => 'refunded']);
        $this->getJson($premium)->assertNotFound();
        $this->actingAs(User::factory()->create())->putJson($url, $payload)->assertForbidden();
    }

    public function test_free_preview_progress_does_not_unlock_fourth_lesson(): void
    {
        $course = Course::factory()->create(['price' => 0, 'status' => 'published']);
        foreach ([1, 2, 3, 4] as $order) {
            $items[$order] = Lesson::factory()->create(['course_id' => $course->id, 'order' => $order, 'status' => 'published']);
        }
        $this->actingAs(User::factory()->create());
        $base = "/api/v1/courses/$course->id/learning";
        $this->postJson("$base/progress", ['lesson_id' => $items[3]->id, 'is_completed' => true])->assertOk();
        $this->getJson($base)->assertJsonPath('data.lessons.2.completed', true)->assertJsonPath('data.lessons.3.locked', true);
        $this->postJson("$base/progress", ['lesson_id' => $items[4]->id, 'is_completed' => true])->assertNotFound();
        $this->postJson('/api/v1/auth/student/logout')->assertOk();
        $this->getJson($base)->assertUnauthorized();
    }

    public function test_owner_editor_and_private_files(): void
    {
        Storage::fake('local');
        $owner = Instructor::factory()->approved()->create();
        $course = Course::factory()->create(['instructor_id' => $owner->id, 'status' => 'published']);
        $url = "/api/v1/courses/$course->id/lessons";
        $this->actingAs($owner, 'instructor');
        foreach ([1, 2, 3, 4] as $order) {
            $id = $this->postJson($url, ['order' => $order, 'title' => "Lesson $order",
                'content_type' => 'piano', 'status' => 'published'])->assertCreated()->json('data.id');
        }
        $lesson = "/api/v1/lessons/$id";
        $this->patchJson($lesson, ['order' => 1, 'piano_octave' => 5])->assertOk();
        $this->getJson($url)->assertJsonPath('data.0.piano_octave', 5);
        $this->patchJson($lesson, ['youtube_url' => 'https://youtube.com.example.org/watch?v=4__cIAvrWHw'])->assertUnprocessable();
        $this->patchJson($lesson, ['youtube_url' => 'https://youtu.be/4__cIAvrWHw?t=40', 'content_type' => 'video', 'practice_piano' => true])
            ->assertOk()->assertJsonPath('data.youtube_id', '4__cIAvrWHw')->assertJsonPath('data.practice_piano', true);
        $this->patchJson($lesson, ['youtube_url' => null])->assertJsonPath('data.youtube_id', null);
        $this->patchJson($lesson, ['youtube_url' => 'https://www.youtube.com/watch?v=uxzhPg5sRhM'])->assertOk();
        foreach (['guitar', 'drums', 'none'] as $instrument) {
            $this->patchJson($lesson, ['practice_instrument' => $instrument])
                ->assertOk()->assertJsonPath('data.practice_instrument', $instrument)->assertJsonPath('data.practice_piano', false);
        }
        $this->patchJson($lesson, ['practice_instrument' => 'invalid'])->assertUnprocessable();
        $this->patchJson($lesson, ['group_notes' => ['kids' => 'Tap C', 'teen' => 'Loop C D E', 'adult' => 'Read the score']])
            ->assertOk()->assertJsonPath('data.group_notes.teen', 'Loop C D E');
        $this->patchJson($lesson, ['group_notes' => ['unknown' => 'invalid']])->assertUnprocessable();
        $video = ['material_type' => 'video', 'title' => 'Demonstration'];
        $this->postJson("$lesson/materials", $video + ['file' => UploadedFile::fake()->create('wrong.mp4', 1, 'text/plain')])
            ->assertUnprocessable();
        $movie = $this->postJson("$lesson/materials", $video + ['file' => UploadedFile::fake()->create('demo.mp4', 2, 'video/mp4')])
            ->assertCreated()->json('data.id');
        $this->get("/api/v1/materials/$movie/file")->assertOk()->assertHeader('Content-Type', 'video/mp4');
        $data = ['title' => 'Score', 'material_type' => 'pdf'];
        $this->postJson("$lesson/materials", $data + ['file' => UploadedFile::fake()->create('bad.exe', 1, 'application/pdf')])->assertUnprocessable();
        $file = $this->postJson("$lesson/materials", $data + ['file' => UploadedFile::fake()->create('score.pdf', 1, 'application/pdf')])
            ->assertCreated()->assertJsonMissingPath('data.file_path')->json('data.id');
        $this->get("/api/v1/materials/$file/file")->assertOk();
        $this->patchJson($lesson, ['order' => 4])->assertOk();
        $this->actingAs(Instructor::factory()->create(), 'instructor')->patchJson($lesson, ['title' => 'Denied'])->assertForbidden();
        $this->getJson("/api/v1/materials/$file/file")->assertNotFound();
        $this->getJson("$lesson/materials")->assertNotFound();
        $this->getJson($lesson)->assertNotFound()->assertDontSee('uxzhPg5sRhM')->assertDontSee('Tap C');
        $this->getJson($url)->assertOk()->assertDontSee('uxzhPg5sRhM');
    }
}
