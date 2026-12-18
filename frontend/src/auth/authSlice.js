import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'
export const registerStudent = createAsyncThunk(
  'auth/registerStudent',
  async (formData, { rejectWithValue }) => {
    try {
      return await apiRequest('/api/v1/auth/register', {
        method: 'POST',
        body: {
          ...formData,
          account_type: 'student',
        },
      })
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const loginStudent = createAsyncThunk(
  'auth/loginStudent',
  async (formData, { rejectWithValue }) => {
    try {
      return await apiRequest('/api/v1/auth/login', {
        method: 'POST',
        body: {
          ...formData,
          account_type: 'student',
        },
      })
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const fetchCurrentAccount = createAsyncThunk(
  'auth/fetchCurrentAccount',
  async (_, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.token

      return await apiRequest('/api/v1/auth/me', { token })
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const logoutStudent = createAsyncThunk(
  'auth/logoutStudent',
  async (_, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.token

      return await apiRequest('/api/v1/auth/logout', {
        method: 'POST',
        token,
      })
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

const initialState = {
  account: null,
  accountType: null,
  token: null,
  isAuthenticated: false,
  status: 'idle',
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null
    },
    clearAuth(state) {
      state.account = null
      state.accountType = null
      state.token = null
      state.isAuthenticated = false
      state.status = 'idle'
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerStudent.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(registerStudent.fulfilled, (state, action) => {
        state.account = action.payload.account
        state.accountType = action.payload.account_type
        state.token = action.payload.token
        state.isAuthenticated = Boolean(action.payload.token)
        state.status = 'succeeded'
      })
      .addCase(registerStudent.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
      .addCase(loginStudent.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loginStudent.fulfilled, (state, action) => {
        state.account = action.payload.account
        state.accountType = action.payload.account_type
        state.token = action.payload.token
        state.isAuthenticated = Boolean(action.payload.token)
        state.status = 'succeeded'
      })
      .addCase(loginStudent.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
      .addCase(fetchCurrentAccount.fulfilled, (state, action) => {
        state.account = action.payload.account
        state.accountType = action.payload.account_type
        state.isAuthenticated = Boolean(state.token)
      })
      .addCase(fetchCurrentAccount.rejected, (state) => {
        state.account = null
        state.accountType = null
        state.token = null
        state.isAuthenticated = false
      })
      .addCase(logoutStudent.fulfilled, (state) => {
        state.account = null
        state.accountType = null
        state.token = null
        state.isAuthenticated = false
        state.status = 'idle'
        state.error = null
      })
      .addCase(logoutStudent.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
  },
})

export const { clearAuthError, clearAuth } = authSlice.actions
export default authSlice.reducer