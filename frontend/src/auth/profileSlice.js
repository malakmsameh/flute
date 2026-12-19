import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'
import { logoutStudent } from './authSlice'

export const fetchStudentProfile = createAsyncThunk(
  'profile/fetchStudentProfile',
  async (_, { rejectWithValue }) => {
    try {
      const result = await apiRequest('/api/v1/profile')
      return result.profile
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const updateStudentProfile = createAsyncThunk(
  'profile/updateStudentProfile',
  async (details, { dispatch, rejectWithValue }) => {
    try {
      await apiRequest('/api/v1/profile', { method: 'PATCH', body: details })
      await dispatch(fetchStudentProfile()).unwrap()
      return true
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

const profileSlice = createSlice({
  name: 'profile',
  initialState: { profile: null, loadStatus: 'idle', saveStatus: 'idle', error: '' },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(logoutStudent.fulfilled, () => profileSlice.getInitialState())
      .addCase(fetchStudentProfile.pending, (state) => { state.loadStatus = 'loading'; state.error = '' })
      .addCase(fetchStudentProfile.fulfilled, (state, action) => { state.profile = action.payload; state.loadStatus = 'succeeded' })
      .addCase(fetchStudentProfile.rejected, (state, action) => { state.loadStatus = 'failed'; state.error = action.payload || action.error.message || '' })
      .addCase(updateStudentProfile.pending, (state) => { state.saveStatus = 'loading'; state.error = '' })
      .addCase(updateStudentProfile.fulfilled, (state) => { state.saveStatus = 'succeeded' })
      .addCase(updateStudentProfile.rejected, (state, action) => { state.saveStatus = 'failed'; state.error = action.payload || action.error.message || '' })
  },
})

export default profileSlice.reducer
