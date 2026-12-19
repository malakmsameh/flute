<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Course;
use App\Services\AiContentService;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class TeachingPlanController extends Controller
{
    private function parameters(Request $request): array
    {
        $teacher = AccountContext::requireAccount();
        abort_unless(AccountContext::type() === 'instructor' && $teacher->status === 'active'
            && $teacher->approval_status === 'approved', 403);

        $input = $request->validate([
            'category_id' => ['required', 'integer'],
            'language' => ['required', 'in:ar,en'],
            'audience' => ['required', 'in:kids,teen,adult'],
            'level' => ['required', 'in:beginner,intermediate,advanced'],
            'lesson_count' => ['required', 'integer', 'between:2,8'],
            'goal' => ['nullable', 'string', 'max:300'],
        ]);
        $instrument = Category::where('status', 'active')->where('category_type', 'instrument')
            ->find($input['category_id']);
        abort_unless($instrument, 422, 'Choose an active instrument.');

        return [$teacher, $instrument, $input];
    }

    private function rules(int $count): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:2000'],
            'lessons' => ['required', 'array', 'list', 'size:'.$count],
            'lessons.*.title' => ['required', 'string', 'max:255'],
            'lessons.*.objective' => ['required', 'string', 'max:800'],
            'lessons.*.demonstration' => ['required', 'string', 'max:1500'],
            'lessons.*.practice' => ['required', 'string', 'max:1500'],
            'lessons.*.check' => ['required', 'string', 'max:800'],
        ];
    }

    public function suggest(Request $request, AiContentService $ai): JsonResponse
    {
        [, $instrument, $input] = $this->parameters($request);
        $ages = ['kids' => '5–12', 'teen' => '13–18', 'adult' => '19+'];
        $guidance = match ($instrument->slug) {
            'guitar' => 'Guitar = القيتار. String = وتر, fret = دستان (fret), chord = كورد. Use standard tuning. For first chord changes use Em (022000) to Am (x02210), low to high. Demonstrate one string at a time, then four slow strums per chord. Keep chord names consistent.',
            'piano' => 'Piano = البيانو. Key = مفتاح. Middle C (دو) is directly left of a pair of black keys. For first melodies use C D E (دو ري مي) with right-hand fingers 1 2 3.',
            'drums' => 'Drums = الطبول. Use kick (الطبل الكبير), snare (السنير), hi-hat (الهاي هات). For a first 4/4 groove start with kick on 1 and 3, snare on 2 and 4, then add hi-hat.',
            default => 'Use conventional terminology and techniques specific to the instrument. Avoid invented fingerings.',
        };
        $arabic = match ($instrument->slug) {
            'guitar' => 'الآلة هي القيتار. أبقِ رموز الكوردات بالإنجليزية مثل Em وAm دون ترجمة. للتبديل بين كوردين: اعرض كل كورد على حدة، ثم اعزف أربع ضربات لكل كورد. اطلب من الطالب التبديل ببطء مع نبض ثابت وتسجيل محاولته. لا تذكر أرقام الأصابع أو مواضع الأوتار.',
            'piano' => 'الآلة هي البيانو. تقع دو الوسطى إلى يسار مجموعة من مفتاحين أسودين. للمبتدئ استخدم دو ري مي باليد اليمنى، ثم ابتكر تمرينًا قصيرًا لترديد لحن مسموع.',
            'drums' => 'الآلة هي الطبول. ابدأ بإيقاع رباعي بسيط، الطبل الكبير على ١ و٣ والسنير على ٢ و٤، ثم أضف الهاي هات تدريجيًا.',
            default => 'استعمل مصطلحات الآلة بدقة ولا تخترع أسماء للنغمات.',
        };
        $instructions = $input['language'] === 'ar'
            ? 'أنت مدرّس موسيقى تساعد زميلًا جديدًا على إعداد دورة مسجلة. اكتب كل القيم بالعربية حتى لو كان هدف الطالب مكتوبًا بلغة أخرى. أبقِ مفاتيح JSON ورموز النغمات والكوردات كما هي. '
                .'صمّم حصصًا متدرجة تحقق هدف الطالب وفق عمره ومستواه. لكل حصة اكتب عنوانًا وهدفًا قابلًا للقياس، ثم اشرح للمدرّس ما يعرضه في الفيديو، وأعط الطالب تمرينًا محدّد المدة والتكرارات، واختم بمعيار نجاح ونصيحة لتصحيح خطأ شائع. '
                .'اكتب جملة قصيرة لكل حقل. مثال: اعزف المقطع ببطء ثلاث مرات من دون توقف. التزم بهذه الإرشادات حين تناسب الهدف: '.$arabic
            : 'You coach a new music instructor planning a recorded course. Write every value in English even if the learning goal is in another language. '
            .'Build a sequence from the learner level toward the goal. If no goal is given choose a realistic musical outcome. '
            .'Adapt the pace and vocabulary to the age group. Use specific notes, fingering or rhythms appropriate to this instrument. '
            .'Each lesson builds on the previous one. Give one observable objective, a concrete demonstration for the teacher to record, '
            .'a timed student exercise with repetitions, and a measurable readiness check with a tip for a common mistake. '
            .'Use these reference details only where relevant to the goal: '.$guidance.' '
            .'Use one short sentence per field.';
        $plan = $ai->generateJson(
            $instructions.' Plain text only, no markdown. Maximum 25 words per field. No links. Return exactly lesson_count lessons. '
            .'JSON schema: {"title":"...","description":"...","lessons":[{"title":"...","objective":"...","demonstration":"...","practice":"...","check":"..."}]}',
            [
                'instrument' => $instrument->name_en ?: $instrument->name,
                'language' => $input['language'] === 'ar' ? 'Arabic' : 'English',
                'ages' => $ages[$input['audience']], 'level' => $input['level'],
                'lesson_count' => (int) $input['lesson_count'], 'goal' => $input['goal'] ?? '',
            ],
            $input['language'] === 'ar' ? 'gemma3:4b' : null,
            localOnly: true
        );
        $validator = Validator::make($plan, $this->rules($input['lesson_count']));
        abort_if($validator->fails(), 502, 'Incomplete teaching plan. Please try again.');

        return ApiResponse::success(['plan' => $validator->validated(), 'requires_instructor_review' => true]);
    }

    public function save(Request $request): JsonResponse
    {
        [$teacher, $instrument, $input] = $this->parameters($request);
        $request->validate(['reviewed' => ['required', 'accepted'], 'plan' => ['required', 'array']]);
        $plan = Validator::make($request->input('plan'), $this->rules($input['lesson_count']))->validate();
        $lang = $input['language'];
        $course = DB::transaction(function () use ($teacher, $instrument, $input, $plan, $lang) {
            $course = Course::create([
                'instructor_id' => $teacher->id, 'category_id' => $instrument->id,
                'level' => $input['level'], 'status' => 'draft', 'source_locale' => $lang,
                'title' => $plan['title'], 'title_'.$lang => $plan['title'],
                'description' => $plan['description'], 'description_'.$lang => $plan['description'],
                'price' => 0, 'currency' => 'JOD',
            ]);
            $labels = $lang === 'ar' ? ['العرض العملي', 'التمرين', 'اختبار الفهم'] : ['Demonstration', 'Practice', 'Self-check'];
            foreach ($plan['lessons'] as $index => $step) {
                $content = implode("\n\n", [
                    $labels[0]."\n".$step['demonstration'], $labels[1]."\n".$step['practice'], $labels[2]."\n".$step['check'],
                ]);
                $course->lessons()->create([
                    'order' => $index + 1, 'status' => 'draft', 'source_locale' => $lang,
                    'title' => $step['title'], 'title_'.$lang => $step['title'],
                    'description' => $step['objective'], 'description_'.$lang => $step['objective'],
                    'learning_objectives' => [$step['objective']], 'content_type' => 'text',
                    'content' => $content, 'content_'.$lang => $content,
                    'group_notes' => [$input['audience'] => $content],
                    'practice_instrument' => in_array($instrument->slug, ['piano', 'guitar', 'drums'], true) ? $instrument->slug : 'none',
                ]);
            }

            return $course;
        });

        return ApiResponse::success($course->only('id', 'status'), 'Draft saved.', 201);
    }
}
