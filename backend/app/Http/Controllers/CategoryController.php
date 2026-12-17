<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Category::query()->withCount('courses');

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }
        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        return ApiResponse::paginated($query->orderBy($request->string('sort', 'name')->toString() === 'name' ? 'name' : 'id')
            ->paginate((int) $request->integer('per_page', 15)));
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage categories.');
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:categories,slug'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'string', 'max:2048'],
            'status' => ['nullable', 'in:active,inactive'],
        ]);
        $validated['slug'] = $validated['slug'] ?? Str::slug($validated['name']);

        $category = Category::create($validated);

        return ApiResponse::success($category, 'Category created successfully.', 201);
    }

    public function show(Category $category): JsonResponse
    {
        return ApiResponse::success($category->loadCount('courses')->load(['instructors:id,name']));
    }

    public function update(Request $request, Category $category): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage categories.');
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255', 'unique:categories,name,'.$category->id],
            'slug' => ['sometimes', 'string', 'max:255', 'unique:categories,slug,'.$category->id],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'string', 'max:2048'],
            'status' => ['sometimes', 'in:active,inactive'],
        ]);

        $category->update($validated);

        return ApiResponse::success($category->fresh(), 'Category updated successfully.');
    }

    public function destroy(Category $category): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage categories.');
        abort_if($category->courses()->exists(), 409, 'Category cannot be deleted while it has courses.');

        $category->delete();

        return ApiResponse::success(null, 'Category deleted successfully.', 200);
    }
}
