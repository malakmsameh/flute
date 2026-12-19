import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'

export const fetchStudentPreferences = createAsyncThunk(
  'preferences/fetchStudentPreferences',
  async (_, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.token

      return await apiRequest('/api/v1/student/preferences', { token })
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const saveStudentPreferences = createAsyncThunk(
  'preferences/saveStudentPreferences',
  async (categoryIds, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.token

      return await apiRequest('/api/v1/student/preferences', {
        method: 'PUT',
        body: { category_ids: categoryIds },
        token,
      })
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

const initialState = {
  categories: [],
  selectedCategoryIds: [],
  fetchStatus: 'idle',
  saveStatus: 'idle',
  error: null,
}

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    clearPreferencesError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudentPreferences.pending, (state) => {
        state.fetchStatus = 'loading'
        state.error = null
      })
      .addCase(fetchStudentPreferences.fulfilled, (state, action) => {
        state.fetchStatus = 'succeeded'
        state.categories = action.payload.categories
        state.selectedCategoryIds = action.payload.selected_category_ids
      })
      .addCase(fetchStudentPreferences.rejected, (state, action) => {
        state.fetchStatus = 'failed'
        state.error = action.payload || action.error.message
      })
      .addCase(saveStudentPreferences.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveStudentPreferences.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.selectedCategoryIds = action.payload.selected_category_ids
      })
      .addCase(saveStudentPreferences.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || action.error.message
      })
  },
})

export const { clearPreferencesError } = preferencesSlice.actions
export default preferencesSlice.reducer