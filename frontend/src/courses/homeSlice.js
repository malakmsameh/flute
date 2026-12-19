import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiData, apiRequest } from '../api/client'

export const fetchHomeDiscovery = createAsyncThunk('homeDiscovery/fetch', async (_, { getState }) => {
  const { token, accountType } = getState().auth
  const [featuredResult, popularResult, categoriesResult, session] = await Promise.all([
    apiRequest('/api/v1/courses/featured?per_page=4'),
    apiRequest('/api/v1/courses/popular?per_page=4'),
    apiRequest('/api/v1/categories?category_type=instrument&per_page=100'),
    (token && accountType === 'student'
      ? apiRequest('/api/v1/auth/me', { token }).then((result) => ({ ...result, role: result.account_type }))
      : apiRequest('/api/v1/session').then((result) => apiData(result))
    ).catch(() => null),
  ])

  let recommended = []
  if (session?.role === 'student') {
    try {
      recommended = apiData(await apiRequest('/api/v1/courses/recommended?per_page=4', { token })) || []
    } catch {
      recommended = apiData(popularResult) || []
    }
  }

  return {
    featured: apiData(featuredResult) || [],
    popular: apiData(popularResult) || [],
    recommended,
    instruments: apiData(categoriesResult) || [],
    student: session?.role === 'student',
  }
})

const homeSlice = createSlice({
  name: 'homeDiscovery',
  initialState: {
    featured: [],
    popular: [],
    recommended: [],
    instruments: [],
    student: false,
    loading: false,
    error: '',
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchHomeDiscovery.pending, (state) => {
        state.loading = true
        state.error = ''
      })
      .addCase(fetchHomeDiscovery.fulfilled, (state, action) => {
        state.loading = false
        Object.assign(state, action.payload)
      })
      .addCase(fetchHomeDiscovery.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Unable to load courses.'
      })
  },
})

export default homeSlice.reducer
