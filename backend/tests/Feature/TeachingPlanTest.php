<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TeachingPlanTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/v1/courses/ai/teaching-plan';

    private function settings(): array
    {
        $piano = Category::factory()->create([
            'slug' => 'piano', 'name_en' => 'Piano', 'category_type' => 'instrument', 'status' => 'active',
        ]);

        return [
            'category_id' => $piano->id, 'audience' => 'kids', 'language' => 'ar',
            'lesson_count' => 2, 'level' => 'beginner', 'goal' => 'دو ري مي',
        ];
    }

    public function test_preview_and_reviewed_drafts_are_separate(): void
    {
        config(['services.ai.api_key' => 'test', 'services.ai.endpoint' => 'https://ai.test/v1', 'services.ai.model' => 'test']);
        $input = $this->settings();
        $teacher = Instructor::factory()->approved()->create();
        $step = ['title' => 'دو', 'objective' => 'تمييز النغمة', 'demonstration' => 'اعزف دو', 'practice' => 'كرّر مرتين', 'check' => 'حدّد المفتاح'];
        $plan = ['title' => 'بيانو', 'description' => 'نغمات', 'lessons' => [$step, ['title' => 'ري'] + $step]];
        Http::preventStrayRequests();
        Http::fake(['http://127.0.0.1:11434/v1/models' => Http::response(['data' => []]),
            'http://127.0.0.1:11434/v1/chat/completions' => Http::response(['choices' => [['message' => ['content' => json_encode($plan)]]]])]);
        $this->actingAs($teacher, 'instructor')->postJson(self::URL, $input)
            ->assertOk()->assertJsonPath('data.plan.lessons.1.title', 'ري');
        Http::assertSent(function ($request) {
            if ($request->method() !== 'POST') {
                return false;
            }
            $data = json_decode($request['messages'][1]['content'], true);

            return $data['instrument'] === 'Piano' && $data['ages'] === '5–12' && $data['language'] === 'Arabic';
        });
        $plan['title'] = 'خطة معدّلة';
        $input['plan'] = $plan;
        $this->postJson(self::URL.'/draft', $input)->assertUnprocessable();
        $this->assertDatabaseCount('courses', 0);
        $this->postJson(self::URL.'/draft', $input + ['reviewed' => true, 'status' => 'published', 'instructor_id' => 999])
            ->assertCreated()->assertJsonPath('data.status', 'draft');
        $course = Course::sole();
        $this->assertSame($teacher->id, $course->instructor_id);
        $this->assertSame($plan['title'], $course->title);
        $this->assertSame(2, $course->lessons()->where('status', 'draft')->count());
        $this->assertSame('piano', $course->lessons()->first()->practice_instrument);
        $this->assertSame('ري', $course->lessons()->where('order', 2)->first()->title);
        Http::assertSentCount(2);
        Http::assertNotSent(fn ($request) => str_contains($request->url(), 'ai.test'));
    }

    public function test_student_cannot_generate_or_save(): void
    {
        Http::fake();
        $this->actingAs(User::factory()->create())->postJson(self::URL)->assertForbidden();
        $this->postJson(self::URL.'/draft')->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_incomplete_provider_response_is_rejected(): void
    {
        config(['services.ai.api_key' => 'test', 'services.ai.endpoint' => 'https://ai.test/v1', 'services.ai.model' => 'test']);
        Http::preventStrayRequests();
        Http::fake(['http://127.0.0.1:11434/v1/models' => Http::response(['data' => []]),
            'http://127.0.0.1:11434/v1/chat/completions' => Http::response(['choices' => [['message' => ['content' => '{"lessons":[]}']]]])]);
        $this->actingAs(Instructor::factory()->approved()->create(), 'instructor')
            ->postJson(self::URL, $this->settings())->assertStatus(502);
        $this->assertDatabaseCount('courses', 0);
    }
}
