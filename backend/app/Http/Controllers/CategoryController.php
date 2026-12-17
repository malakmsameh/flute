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
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:200'],
            'category_type' => ['sometimes', 'in:instrument,subject'],
            'status' => ['sometimes', 'in:active,inactive'],
            'sort' => ['sometimes', 'in:name,id'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);
        $query = Category::query()->withCount('courses');
        if (AccountContext::type() !== 'admin') {
            $query->where('status', 'active');
        }

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('name_ar', 'like', "%{$search}%")
                    ->orWhere('name_en', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }
        if (isset($filters['category_type'])) {
            $query->where('category_type', $filters['category_type']);
        }
        if (AccountContext::type() === 'admin' && isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $sortColumn = ($filters['sort'] ?? 'name') === 'name'
            ? (app()->getLocale() === 'ar' ? 'name_ar' : 'name_en')
            : 'id';
        $paginator = $query->orderBy($sortColumn)->paginate($filters['per_page'] ?? 15);
        $paginator->getCollection()->transform(fn (Category $category) => $this->localizeCategory($category));

        return ApiResponse::paginated($paginator);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage categories.');
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:categories,slug'],
            'description' => ['nullable', 'string'],
            'name_ar' => ['nullable', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'description_ar' => ['nullable', 'string'],
            'description_en' => ['nullable', 'string'],
            'category_type' => ['sometimes', 'in:instrument,subject'],
            'image' => ['nullable', 'string', 'max:2048'],
            'status' => ['nullable', 'in:active,inactive'],
        ]);
        $validated['slug'] = $validated['slug'] ?? Str::slug($validated['name']);
        if (! isset($validated['name_'.app()->getLocale()])) {
            $validated['name_'.app()->getLocale()] = $validated['name'];
        }

        $category = Category::create($validated);

        return ApiResponse::success($category, 'Category created successfully.', 201);
    }

    public function show(Category $category): JsonResponse
    {
        return ApiResponse::success($this->localizeCategory($category->loadCount('courses')->load(['instructors:id,name'])));
    }

    public function update(Request $request, Category $category): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage categories.');
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255', 'unique:categories,name,'.$category->id],
            'slug' => ['sometimes', 'string', 'max:255', 'unique:categories,slug,'.$category->id],
            'description' => ['nullable', 'string'],
            'name_ar' => ['sometimes', 'nullable', 'string', 'max:255'],
            'name_en' => ['sometimes', 'nullable', 'string', 'max:255'],
            'description_ar' => ['sometimes', 'nullable', 'string'],
            'description_en' => ['sometimes', 'nullable', 'string'],
            'category_type' => ['sometimes', 'in:instrument,subject'],
            'image' => ['nullable', 'string', 'max:2048'],
            'status' => ['sometimes', 'in:active,inactive'],
        ]);

        $category->update($validated);

        return ApiResponse::success($this->localizeCategory($category->fresh()), 'Category updated successfully.');
    }

    public function destroy(Category $category): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage categories.');
        abort_if($category->courses()->exists(), 409, 'Category cannot be deleted while it has courses.');

        $category->delete();

        return ApiResponse::success(null, 'Category deleted successfully.', 200);
    }

    private function localizeCategory(Category $category): Category
    {
        $category->setAttribute('name', $category->localizedName());
        $category->setAttribute('description', $category->localizedDescription());

        return $category;
    }
}
