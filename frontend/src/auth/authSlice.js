import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'
export const registerStudent = createAsyncThunk(
  'auth/registerStudent',
  async (formData, { rejectWithValue }) => {
    try {
      await apiRequest('/api/preferences/locale')
      return await apiRequest('/api/v1/auth/student/register', {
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

// Get the CSRF cookie before posting credentials to the role-specific session endpoint.
export const loginAccount = createAsyncThunk(
  'auth/loginAccount',
  async ({ role, credentials }, { rejectWithValue }) => {
    try {
      await apiRequest('/api/preferences/locale')
      const { data } = await apiRequest('/api/v1/auth/' + role + '/login', {
        method: 'POST',
        body: credentials,
      })
      if (data.role !== role) throw new Error('Please check your account type.')
      return { account: data, account_type: data.role }
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const fetchCurrentAccount = createAsyncThunk(
  'auth/fetchCurrentAccount',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiRequest('/api/v1/session')
      return { account: data, account_type: data.role }
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const logoutStudent = createAsyncThunk(
  'auth/logoutStudent',
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest('/api/v1/auth/student/logout', {
        method: 'POST',
      })
    } catch (error) {
      if (error.status === 401) return null
      return rejectWithValue(error.message)
    }
  },
)

const initialState = {
  account: null,
  accountType: null,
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
        state.isAuthenticated = true
        state.status = 'succeeded'
      })
      .addCase(registerStudent.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
      .addCase(loginAccount.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loginAccount.fulfilled, (state, action) => {
        state.account = action.payload.account
        state.accountType = action.payload.account_type
        state.isAuthenticated = true
        state.status = 'succeeded'
      })
      .addCase(loginAccount.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
      .addCase(fetchCurrentAccount.fulfilled, (state, action) => {
        state.account = action.payload.account
        state.accountType = action.payload.account_type
        state.isAuthenticated = true
      })
      .addCase(fetchCurrentAccount.rejected, (state) => {
        state.account = null
        state.accountType = null
        state.isAuthenticated = false
      })
      .addCase(logoutStudent.fulfilled, (state) => {
        state.account = null
        state.accountType = null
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
