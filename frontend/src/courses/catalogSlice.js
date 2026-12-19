import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'

const emptyFilters = {
  search: '', categoryIds: [], level: '', minPrice: '', maxPrice: '', currency: '', sort: 'date', direction: 'desc',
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
  if (filters.minPrice !== '') query.set('min_price', filters.minPrice)
  if (filters.maxPrice !== '') query.set('max_price', filters.maxPrice)
  if (filters.currency) query.set('currency', filters.currency)
  query.set('sort', filters.sort)
  query.set('direction', filters.direction)
  filters.categoryIds.forEach((id) => query.append('category_ids[]', id))
  return apiRequest(`/api/v1/courses?${query}`)
})

const catalogSlice = createSlice({
  name: 'catalog',
  initialState: {
    filters: {
      ...emptyFilters,
      categoryIds: initialCategoryIds,
      level: searchParams.get('level') || '',
    },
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
  },
})

export const { filtersApplied, pageChanged } = catalogSlice.actions
export default catalogSlice.reducer
