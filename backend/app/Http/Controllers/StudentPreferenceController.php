<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\User;
use App\Support\AccountContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use App\Models\Course;

class StudentPreferenceController extends Controller
{
    public function show()
    {
        $student = AccountContext::requireAccount();

        abort_unless($student instanceof User, 403, 'Only students can view these preferences.');

        return response()->json([
            'learning_level' => $student->learning_level,
            'categories' => Category::where('status', 'active')
            ->where('category_type', 'instrument')
                ->orderBy('name_ar')
                ->get(['id', 'name_ar', 'slug'])
                ->map(fn (Category $category) => [
                    'id' => $category->id,
                    'name' => $category->name_ar ?: $category->localizedName('ar'),
                    'slug' => $category->slug,
                ]),
            'selected_category_ids' => $student->preferredCategories()
                ->where('categories.category_type', 'instrument')
                ->pluck('categories.id'),
        ]);
    }

    public function update(Request $request)
    {
        $student = AccountContext::requireAccount();

        abort_unless($student instanceof User, 403, 'Only students can update these preferences.');

        $data = $request->validate([
            'learning_level' => ['sometimes', 'required', Rule::in(['beginner', 'intermediate', 'advanced'])],
            'category_ids' => ['required', 'array', 'min:1', 'max:6'],
            'category_ids.*' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('categories', 'id')->where('status', 'active')->where('category_type', 'instrument'),
                
            ],
        ]);

        DB::transaction(function () use ($student, $data): void {
            $student->preferredCategories()->sync($data['category_ids']);

            if (array_key_exists('learning_level', $data)) {
                $student->forceFill(['learning_level' => $data['learning_level']])->save();
            }
        });

        return response()->json([
            'message' => 'Music preferences saved successfully.',
            'learning_level' => $student->learning_level,
            'selected_category_ids' => $student->preferredCategories()
                ->pluck('categories.id'),
        ]);
    }

    public function recommendedCourses()
{
    $student = AccountContext::requireAccount();

    abort_unless($student instanceof User, 403, 'Only students can view recommendations.');


    $categoryIds = $student->preferredCategories()
    ->where('categories.category_type', 'instrument')
    ->pluck('categories.id');

    if ($categoryIds->isEmpty()) {
        return response()->json([
            'message' => 'Choose your music preferences first.',
            'courses' => [],
        ]);
    }

    $courses = Course::query()
        ->with([
            'instructor:id,name,profile_image',
            'category:id,name,slug',
        ])
        ->where('status', 'published')
        ->whereIn('category_id', $categoryIds)
        ->latest()
        ->paginate(12);

    return response()->json([
        'courses' => $courses,
    ]);
}
}
