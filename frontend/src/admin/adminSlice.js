import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiData, apiRequest } from '../api/client'

const resourceEndpoints = {
  students: '/api/v1/students',
  instructors: '/api/v1/instructors',
  courses: '/api/v1/courses',
  categories: '/api/v1/categories',
  payments: '/api/v1/payments',
  rewards: '/api/v1/badges',
  reports: '/api/v1/admin/reported-reviews',
  moderation: '/api/v1/admin/reported-reviews',
}

async function requireAdmin() {
  const session = apiData(await apiRequest('/api/v1/session'))
  if (session.role !== 'admin') {
    throw new Error('This page is available to administrators only.')
  }
  return session
}

export const fetchAdminSession = createAsyncThunk('admin/fetchSession', async (_, { rejectWithValue }) => {
  try {
    return await requireAdmin()
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

function rejectRequest(rejectWithValue, error) {
  return rejectWithValue(error.message || 'The request could not be completed.')
}

export const fetchAdminOverview = createAsyncThunk('admin/fetchOverview', async (_, { rejectWithValue }) => {
  try {
    await requireAdmin()
    return apiData(await apiRequest('/api/v1/admin/dashboard-summary'))
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const fetchAdminApprovals = createAsyncThunk('admin/fetchApprovals', async ({ coursePage = 1, instructorPage = 1 } = {}, { rejectWithValue }) => {
  try {
    await requireAdmin()
    const [coursesResult, instructorsResult] = await Promise.all([
      apiRequest(`/api/v1/courses?status=pending_review&per_page=10&page=${coursePage}&sort=date&direction=asc`),
      apiRequest(`/api/v1/instructors?approval_status=pending&per_page=10&page=${instructorPage}`),
    ])
    return {
      courses: apiData(coursesResult) || [],
      instructors: apiData(instructorsResult) || [],
      coursePagination: { current_page: coursesResult.current_page || 1, last_page: coursesResult.last_page || 1, total: coursesResult.total || 0 },
      instructorPagination: { current_page: instructorsResult.current_page || 1, last_page: instructorsResult.last_page || 1, total: instructorsResult.total || 0 },
    }
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const fetchAdminResources = createAsyncThunk('admin/fetchResource', async ({ resource, page = 1, search = '' }, { rejectWithValue }) => {
  try {
    await requireAdmin()
    const endpoint = resourceEndpoints[resource]
    if (!endpoint) throw new Error('This admin section is not available.')

    const query = new URLSearchParams({ page: String(page), per_page: '10' })
    if (search.trim() && ['students', 'instructors', 'courses', 'categories', 'rewards', 'reports', 'moderation'].includes(resource)) {
      query.set('search', search.trim())
    }
    const result = await apiRequest(`${endpoint}?${query.toString()}`)
    return {
      resource,
      items: apiData(result) || [],
      pagination: {
        current_page: result.current_page || 1,
        last_page: result.last_page || 1,
        total: result.total || 0,
      },
    }
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const fetchCourseCategories = createAsyncThunk('admin/fetchCourseCategories', async (_, { rejectWithValue }) => {
  try {
    await requireAdmin()
    return apiData(await apiRequest('/api/v1/categories?per_page=100&status=active')) || []
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const reviewAdminCourse = createAsyncThunk('admin/reviewCourse', async ({ course, decision, feedback }, { rejectWithValue }) => {
  try {
    await apiRequest(`/api/v1/courses/${course.id}/review`, {
      method: 'POST',
      body: { decision, ...(decision === 'reject' ? { feedback } : {}) },
    })
    return { courseId: course.id, decision }
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const reviewAdminInstructor = createAsyncThunk('admin/reviewInstructor', async ({ instructor, approval_status, rejection_reason }, { rejectWithValue }) => {
  try {
    await apiRequest(`/api/v1/instructors/${instructor.id}`, {
      method: 'PATCH',
      body: { approval_status, ...(rejection_reason ? { rejection_reason } : {}) },
    })
    return { instructorId: instructor.id }
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const updateAdminRecord = createAsyncThunk('admin/updateRecord', async ({ resource, item, body }, { rejectWithValue }) => {
  try {
    let result
    if (resource === 'courses' && body.status === 'published') {
      result = await apiRequest(`/api/v1/courses/${item.id}/review`, { method: 'POST', body: { decision: 'approve' } })
    } else if (resource === 'courses' && body.status === 'draft') {
      result = await apiRequest(`/api/v1/courses/${item.id}/unpublish`, { method: 'POST' })
    } else if (resource === 'courses' && body.status === 'archived') {
      result = await apiRequest(`/api/v1/courses/${item.id}/archive`, { method: 'POST' })
    } else {
      const collection = resource === 'students' ? 'students' : resource === 'rewards' ? 'badges' : resource
      result = await apiRequest(`/api/v1/${collection}/${item.id}`, { method: 'PATCH', body })
    }
    return { resource, item: apiData(result) }
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const deleteAdminCategory = createAsyncThunk('admin/deleteCategory', async (categoryId, { rejectWithValue }) => {
  try {
    await apiRequest(`/api/v1/categories/${categoryId}`, { method: 'DELETE' })
    return categoryId
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const createAdminCategory = createAsyncThunk('admin/createCategory', async (category, { rejectWithValue }) => {
  try {
    return apiData(await apiRequest('/api/v1/categories', { method: 'POST', body: category }))
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

export const moderateReportedReview = createAsyncThunk('admin/moderateReview', async ({ reviewId, decision }, { rejectWithValue }) => {
  try {
    await apiRequest(`/api/v1/reviews/${reviewId}/moderate`, { method: 'POST', body: { decision } })
    return reviewId
  } catch (error) {
    return rejectRequest(rejectWithValue, error)
  }
})

const adminSlice = createSlice({
  name: 'admin',
  initialState: {
    session: { account: null, loading: false, error: '' },
    overview: { data: null, loading: false, error: '' },
    approvals: {
      courses: [], instructors: [],
      coursePagination: { current_page: 1, last_page: 1, total: 0 },
      instructorPagination: { current_page: 1, last_page: 1, total: 0 },
      loading: false, error: '',
    },
    courseCategories: [],
    resources: {},
  },
  reducers: {
    adminRecordChanged(state, action) {
      const { resource, item } = action.payload
      const section = state.resources[resource]
      if (section) section.items = section.items.map((record) => record.id === item.id ? { ...record, ...item } : record)
    },
    adminRecordRemoved(state, action) {
      const { resource, itemId } = action.payload
      const section = state.resources[resource]
      if (section) {
        section.items = section.items.filter((item) => item.id !== itemId)
        section.pagination.total = Math.max(0, section.pagination.total - 1)
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminSession.pending, (state) => {
        state.session.loading = true
        state.session.error = ''
      })
      .addCase(fetchAdminSession.fulfilled, (state, action) => {
        state.session.loading = false
        state.session.account = action.payload
      })
      .addCase(fetchAdminSession.rejected, (state, action) => {
        state.session.loading = false
        state.session.account = null
        state.session.error = action.payload || action.error.message || 'Sign in with an administrator account to continue.'
      })
      .addCase(fetchAdminOverview.pending, (state) => {
        state.overview.loading = true
        state.overview.error = ''
      })
      .addCase(fetchAdminOverview.fulfilled, (state, action) => {
        state.overview.loading = false
        state.overview.data = action.payload
      })
      .addCase(fetchAdminOverview.rejected, (state, action) => {
        state.overview.loading = false
        state.overview.error = action.payload || action.error.message || 'Unable to load the dashboard.'
      })
      .addCase(fetchAdminApprovals.pending, (state) => {
        state.approvals.loading = true
        state.approvals.error = ''
      })
      .addCase(fetchAdminApprovals.fulfilled, (state, action) => {
        state.approvals.loading = false
        state.approvals.courses = action.payload.courses
        state.approvals.instructors = action.payload.instructors
        state.approvals.coursePagination = action.payload.coursePagination
        state.approvals.instructorPagination = action.payload.instructorPagination
      })
      .addCase(fetchAdminApprovals.rejected, (state, action) => {
        state.approvals.loading = false
        state.approvals.error = action.payload || action.error.message || 'Unable to load approvals.'
      })
      .addCase(fetchAdminResources.pending, (state, action) => {
        const { resource } = action.meta.arg
        state.resources[resource] = { ...state.resources[resource], loading: true, error: '' }
      })
      .addCase(fetchAdminResources.fulfilled, (state, action) => {
        const { resource, items, pagination } = action.payload
        state.resources[resource] = { items, pagination, loading: false, error: '' }
      })
      .addCase(fetchAdminResources.rejected, (state, action) => {
        const { resource } = action.meta.arg
        state.resources[resource] = {
          ...state.resources[resource],
          loading: false,
          error: action.payload || action.error.message || 'Unable to load records.',
        }
      })
      .addCase(fetchCourseCategories.fulfilled, (state, action) => {
        state.courseCategories = action.payload
      })
      .addCase(reviewAdminCourse.fulfilled, (state, action) => {
        state.approvals.courses = state.approvals.courses.filter((course) => course.id !== action.payload.courseId)
        state.approvals.coursePagination.total = Math.max(0, state.approvals.coursePagination.total - 1)
        state.approvals.coursePagination.last_page = Math.max(1, Math.ceil(state.approvals.coursePagination.total / 10))
      })
      .addCase(reviewAdminInstructor.fulfilled, (state, action) => {
        state.approvals.instructors = state.approvals.instructors.filter((instructor) => instructor.id !== action.payload.instructorId)
        state.approvals.instructorPagination.total = Math.max(0, state.approvals.instructorPagination.total - 1)
        state.approvals.instructorPagination.last_page = Math.max(1, Math.ceil(state.approvals.instructorPagination.total / 10))
      })
      .addCase(updateAdminRecord.fulfilled, (state, action) => {
        const { resource, item } = action.payload
        const section = state.resources[resource]
        if (section) section.items = section.items.map((record) => record.id === item.id ? { ...record, ...item } : record)
      })
      .addCase(deleteAdminCategory.fulfilled, (state, action) => {
        const section = state.resources.categories
        if (section) {
          section.items = section.items.filter((item) => item.id !== action.payload)
          section.pagination.total = Math.max(0, section.pagination.total - 1)
        }
      })
      .addCase(createAdminCategory.fulfilled, (state, action) => {
        const section = state.resources.categories
        if (section) {
          section.items = [...section.items, action.payload]
          section.pagination.total += 1
        }
      })
      .addCase(moderateReportedReview.fulfilled, (state, action) => {
        for (const key of ['reports', 'moderation']) {
          const section = state.resources[key]
          if (section) {
            section.items = section.items.filter((item) => item.id !== action.payload)
            section.pagination.total = Math.max(0, section.pagination.total - 1)
          }
        }
      })
  },
})

export const { adminRecordChanged, adminRecordRemoved } = adminSlice.actions
export default adminSlice.reducer
