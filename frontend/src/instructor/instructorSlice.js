import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiData, apiRequest } from '../api/client'

export const fetchInstructorDashboard = createAsyncThunk('instructor/fetchDashboard', async (_, { rejectWithValue }) => {
  try {
    const account = apiData(await apiRequest('/api/v1/session'))
    if (account.role !== 'instructor') throw new Error('Sign in with an instructor account to open this page.')
    if (account.approval_status !== 'approved' || account.status !== 'active') {
      throw new Error('Your instructor account must be approved and active to open this page.')
    }
    const summary = apiData(await apiRequest('/api/v1/instructor/dashboard-summary'))
    return { account, summary }
  } catch (error) {
    return rejectWithValue(error.message || 'Unable to load the instructor dashboard.')
  }
})

export const fetchInstructorStudents = createAsyncThunk('instructor/fetchStudents', async (page = 1, { rejectWithValue }) => {
  try {
    const result = await apiRequest(`/api/v1/enrollments?per_page=10&page=${page}`)
    return {
      items: apiData(result) || [],
      pagination: {
        current_page: result.current_page || 1,
        last_page: result.last_page || 1,
        total: result.total || 0,
      },
    }
  } catch (error) {
    return rejectWithValue(error.message || 'Unable to load student enrollments.')
  }
})

export const fetchInstructorApplication = createAsyncThunk('instructor/fetchApplication', async (_, { rejectWithValue }) => {
  try {
    const account = apiData(await apiRequest('/api/v1/session'))
    if (account.role !== 'instructor') throw new Error('Sign in with an instructor account to view this page.')
    return account
  } catch (error) {
    return rejectWithValue(error.message || 'Unable to load your application status.')
  }
})

export const updateInstructorProfile = createAsyncThunk('instructor/updateProfile', async (profile, { rejectWithValue }) => {
  try {
    const result = await apiRequest('/api/v1/profile', { method: 'PATCH', body: profile })
    return result.profile
  } catch (error) {
    return rejectWithValue(error.message || 'Unable to save your profile.')
  }
})

export const fetchInstructorProfile = createAsyncThunk('instructor/fetchProfile', async (_, { rejectWithValue }) => {
  try {
    const session = apiData(await apiRequest('/api/v1/session'))
    if (session.role !== 'instructor') throw new Error('Sign in with an instructor account to open settings.')
    if (session.approval_status !== 'approved' || session.status !== 'active') {
      throw new Error('Your instructor account must be approved and active to open settings.')
    }
    const result = await apiRequest('/api/v1/profile')
    return result.profile
  } catch (error) {
    return rejectWithValue(error.message || 'Unable to load your profile.')
  }
})

const instructorSlice = createSlice({
  name: 'instructorDashboard',
  initialState: {
    account: null,
    application: null,
    applicationLoading: false,
    applicationError: '',
    summary: null,
    students: [],
    studentPagination: { current_page: 1, last_page: 1, total: 0 },
    studentsLoading: false,
    loading: false,
    saving: false,
    error: '',
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInstructorDashboard.pending, (state) => {
        state.loading = true
        state.error = ''
      })
      .addCase(fetchInstructorDashboard.fulfilled, (state, action) => {
        state.loading = false
        state.account = action.payload.account
        state.summary = action.payload.summary
      })
      .addCase(fetchInstructorDashboard.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message || 'Unable to load the instructor dashboard.'
      })
      .addCase(fetchInstructorStudents.pending, (state) => {
        state.studentsLoading = true
        state.error = ''
      })
      .addCase(fetchInstructorStudents.fulfilled, (state, action) => {
        state.studentsLoading = false
        state.students = action.payload.items
        state.studentPagination = action.payload.pagination
      })
      .addCase(fetchInstructorStudents.rejected, (state, action) => {
        state.studentsLoading = false
        state.error = action.payload || action.error.message || 'Unable to load student enrollments.'
      })
      .addCase(fetchInstructorApplication.pending, (state) => {
        state.applicationLoading = true
        state.applicationError = ''
      })
      .addCase(fetchInstructorApplication.fulfilled, (state, action) => {
        state.applicationLoading = false
        state.application = action.payload
      })
      .addCase(fetchInstructorApplication.rejected, (state, action) => {
        state.applicationLoading = false
        state.applicationError = action.payload || action.error.message || 'Unable to load your application status.'
      })
      .addCase(updateInstructorProfile.pending, (state) => {
        state.saving = true
        state.error = ''
      })
      .addCase(updateInstructorProfile.fulfilled, (state, action) => {
        state.saving = false
        state.account = { ...state.account, ...action.payload }
      })
      .addCase(updateInstructorProfile.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload || action.error.message || 'Unable to save your profile.'
      })
      .addCase(fetchInstructorProfile.pending, (state) => {
        state.loading = true
        state.error = ''
      })
      .addCase(fetchInstructorProfile.fulfilled, (state, action) => {
        state.loading = false
        state.account = action.payload
      })
      .addCase(fetchInstructorProfile.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message || 'Unable to load your profile.'
      })
  },
})

export default instructorSlice.reducer
