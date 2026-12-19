import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiData, apiRequest } from '../api/client'

const emptyFilters = {
  search: '', categoryIds: [], level: '', sort: 'date', direction: 'desc',
}
const searchParams = new URLSearchParams(window.location.search)
const initialCategoryIds = [
  ...searchParams.getAll('category_ids[]'),
  ...(searchParams.get('category_id') ? [searchParams.get('category_id')] : []),
]

export const fetchCatalog = createAsyncThunk('catalog/fetch', async ({ filters, page }) => {
  const query = new URLSearchParams({ public_only: '1', per_page: '12', page: String(page) })
  if (filters.search) query.set('search', filters.search)
  if (filters.level) query.set('level', filters.level)
  query.set('sort', filters.sort)
  query.set('direction', filters.direction)
  filters.categoryIds.forEach((id) => query.append('category_ids[]', id))
  return apiRequest(`/api/v1/courses?${query}`)
})

export const fetchCatalogCategories = createAsyncThunk('catalog/categories', async () => {
  const categories = []
  let page = 1
  let lastPage
  do {
    const result = await apiRequest(`/api/v1/categories?status=active&per_page=100&page=${page}`)
    categories.push(...(apiData(result) || []))
    lastPage = result.last_page || 1
    page += 1
  } while (page <= lastPage)
  return categories
})

const catalogSlice = createSlice({
  name: 'catalog',
  initialState: {
    filters: {
      ...emptyFilters,
      categoryIds: initialCategoryIds,
      level: searchParams.get('level') || '',
    },
    draft: {
      ...emptyFilters,
      categoryIds: initialCategoryIds,
      level: searchParams.get('level') || '',
    },
    categories: [],
    categoryLoading: false,
    categoryError: '',
    page: 1,
    items: [],
    pagination: { current_page: 1, last_page: 1, total: 0 },
    loading: false,
    error: '',
    requestId: null,
  },
  reducers: {
    filtersApplied(state, action) {
      state.filters = action.payload
      state.draft = action.payload
      state.page = 1
    },
    preferencesApplied(state, action) {
      state.filters = {
        ...state.filters,
        categoryIds: action.payload.categoryIds.map(String),
        level: action.payload.learningLevel || '',
      }
      state.draft = { ...state.filters }
      state.page = 1
    },
    draftChanged(state, action) {
      state.draft = action.payload
    },
    filtersCleared(state) {
      state.draft = { ...emptyFilters }
      state.filters = { ...emptyFilters }
      state.page = 1
    },
    pageChanged(state, action) {
      state.page = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCatalog.pending, (state, action) => {
        state.loading = true
        state.error = ''
        state.requestId = action.meta.requestId
      })
      .addCase(fetchCatalog.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.loading = false
        state.items = action.payload.data || []
        state.pagination = {
          current_page: action.payload.current_page || 1,
          last_page: action.payload.last_page || 1,
          total: action.payload.total || 0,
        }
      })
      .addCase(fetchCatalog.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.loading = false
        state.error = action.error.message || 'Unable to load courses.'
      })
      .addCase(fetchCatalogCategories.pending, (state) => { state.categoryLoading = true; state.categoryError = '' })
      .addCase(fetchCatalogCategories.fulfilled, (state, action) => { state.categoryLoading = false; state.categories = action.payload })
      .addCase(fetchCatalogCategories.rejected, (state, action) => { state.categoryLoading = false; state.categoryError = action.error.message || 'Unable to load categories.' })
  },
})

export const { filtersApplied, preferencesApplied, draftChanged, filtersCleared, pageChanged } = catalogSlice.actions
export default catalogSlice.reducer
