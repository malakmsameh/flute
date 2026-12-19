import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'
import { logoutStudent } from './authSlice'

export const fetchStudentPreferences = createAsyncThunk(
  'preferences/fetchStudentPreferences',
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest('/api/v1/student/preferences')
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const saveStudentPreferences = createAsyncThunk(
  'preferences/saveStudentPreferences',
  async ({ categoryIds, learningLevel }, { rejectWithValue }) => {
    try {
      return await apiRequest('/api/v1/student/preferences', {
        method: 'PUT',
        body: { category_ids: categoryIds, learning_level: learningLevel },
      })
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

const initialState = {
  categories: [],
  selectedCategoryIds: [],
  learningLevel: null,
  fetchStatus: 'idle',
  saveStatus: 'idle',
  error: null,
  draftLevel: null,
  draftCategoryIds: null,
  editing: false,
}

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    clearPreferencesError(state) {
      state.error = null
    },
    beginPreferenceEdit(state) {
      state.draftLevel = state.learningLevel
      state.draftCategoryIds = [...state.selectedCategoryIds]
      state.editing = true
      state.error = null
      state.saveStatus = 'idle'
    },
    cancelPreferenceEdit(state) {
      state.draftLevel = null
      state.draftCategoryIds = null
      state.editing = false
      state.saveStatus = 'idle'
    },
    setDraftLearningLevel(state, action) {
      state.draftLevel = action.payload
    },
    toggleDraftCategory(state, action) {
      const selected = state.draftCategoryIds || [...state.selectedCategoryIds]
      const id = action.payload
      state.draftCategoryIds = selected.includes(id)
        ? selected.filter((categoryId) => categoryId !== id)
        : selected.length < 6 ? [...selected, id] : selected
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logoutStudent.fulfilled, () => initialState)
      .addCase(fetchStudentPreferences.pending, (state) => {
        state.fetchStatus = 'loading'
        state.error = null
      })
      .addCase(fetchStudentPreferences.fulfilled, (state, action) => {
        state.fetchStatus = 'succeeded'
        state.categories = action.payload.categories
        state.selectedCategoryIds = action.payload.selected_category_ids
        state.learningLevel = action.payload.learning_level
        if (!state.editing) {
          state.draftLevel = action.payload.learning_level
          state.draftCategoryIds = action.payload.selected_category_ids
        }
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
        state.learningLevel = action.payload.learning_level
        state.draftLevel = action.payload.learning_level
        state.draftCategoryIds = action.payload.selected_category_ids
        state.editing = false
      })
      .addCase(saveStudentPreferences.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || action.error.message
      })
  },
})

export const {
  clearPreferencesError,
  beginPreferenceEdit,
  cancelPreferenceEdit,
  setDraftLearningLevel,
  toggleDraftCategory,
} = preferencesSlice.actions
export default preferencesSlice.reducer
