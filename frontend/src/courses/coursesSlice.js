import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'

export const fetchCourses = createAsyncThunk('courses/fetch', async (query = '') => {
  return apiRequest(`/api/v1/courses${query ? `?${query}` : ''}`)
})

const coursesSlice = createSlice({
  name: 'courses',
  initialState: {
    items: [],
    pagination: { current_page: 1, last_page: 1, total: 0 },
    loading: false,
    error: '',
  },
  reducers: {
    courseUpdated(state, action) {
      const index = state.items.findIndex((course) => course.id === action.payload.id)
      if (index !== -1) state.items[index] = { ...state.items[index], ...action.payload }
    },
    courseCreated(state, action) {
      const index = state.items.findIndex((course) => course.id === action.payload.id)
      if (index === -1) state.items.unshift(action.payload)
      else state.items[index] = { ...state.items[index], ...action.payload }
      state.pagination.total += index === -1 ? 1 : 0
    },
    courseRemoved(state, action) {
      state.items = state.items.filter((course) => course.id !== action.payload)
      state.pagination.total = Math.max(0, state.pagination.total - 1)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state) => {
        state.loading = true
        state.error = ''
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload.data || []
        state.pagination = {
          current_page: action.payload.current_page || 1,
          last_page: action.payload.last_page || 1,
          total: action.payload.total || 0,
        }
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Unable to load courses.'
      })
  },
})

export const { courseCreated, courseUpdated, courseRemoved } = coursesSlice.actions
export default coursesSlice.reducer
