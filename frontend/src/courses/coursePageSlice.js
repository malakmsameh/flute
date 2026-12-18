import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiData, apiRequest } from '../api/client'

export const fetchCoursePage = createAsyncThunk('coursePage/fetch', async (id) => {
  const [courseResult, reviewsResult, session] = await Promise.all([
    apiRequest(`/api/v1/courses/${id}`),
    apiRequest(`/api/v1/courses/${id}/reviews?per_page=10`),
    apiRequest('/api/v1/session').then((result) => apiData(result)).catch(() => null),
  ])

  let enrollment = null
  let ownReview = null
  if (session?.role === 'student') {
    const result = await apiRequest(`/api/v1/enrollments?course_id=${id}&per_page=100`)
    enrollment = (apiData(result) || [])[0] || null
    if (['active', 'completed'].includes(enrollment?.status)) {
      const reviewResult = await apiRequest(`/api/v1/courses/${id}/my-review`)
      ownReview = apiData(reviewResult)
    }
  }

  return {
    course: apiData(courseResult),
    reviews: apiData(reviewsResult) || [],
    reviewsCount: reviewsResult.total || 0,
    student: session?.role === 'student',
    session,
    enrollment,
    ownReview,
  }
})

export const submitCourseReview = createAsyncThunk('coursePage/submitReview', async ({ courseId, rating, comment }) => {
  return apiData(await apiRequest(`/api/v1/courses/${courseId}/reviews`, {
    method: 'POST',
    body: { rating: Number(rating), comment: comment.trim() || null },
  }))
})

export const updateCourseReview = createAsyncThunk('coursePage/updateReview', async ({ reviewId, rating, comment }) => {
  return apiData(await apiRequest(`/api/v1/reviews/${reviewId}`, {
    method: 'PATCH',
    body: { rating: Number(rating), comment: comment.trim() || null },
  }))
})

export const reportCourseReview = createAsyncThunk('coursePage/reportReview', async ({ reviewId, reason }) => {
  return apiData(await apiRequest(`/api/v1/reviews/${reviewId}/report`, {
    method: 'POST',
    body: { reason: reason.trim() },
  }))
})

export const enrollInCourse = createAsyncThunk('coursePage/enroll', async (courseId) => {
  return apiData(await apiRequest('/api/v1/enrollments', {
    method: 'POST',
    body: { course_id: courseId },
  }))
})

const coursePageSlice = createSlice({
  name: 'coursePage',
  initialState: {
    course: null,
    reviews: [],
    reviewsCount: 0,
    student: false,
    session: null,
    enrollment: null,
    ownReview: null,
    loading: false,
    enrolling: false,
    loadError: '',
    enrollError: '',
    notice: '',
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCoursePage.pending, (state) => {
        state.loading = true
        state.loadError = ''
        state.enrollError = ''
        state.notice = ''
        state.course = null
        state.reviews = []
        state.reviewsCount = 0
        state.enrollment = null
        state.ownReview = null
      })
      .addCase(fetchCoursePage.fulfilled, (state, action) => {
        state.loading = false
        Object.assign(state, action.payload)
      })
      .addCase(fetchCoursePage.rejected, (state, action) => {
        state.loading = false
        state.loadError = action.error.message || 'Unable to load this course.'
      })
      .addCase(enrollInCourse.pending, (state) => {
        state.enrolling = true
        state.enrollError = ''
        state.notice = ''
      })
      .addCase(enrollInCourse.fulfilled, (state, action) => {
        state.enrolling = false
        state.enrollment = action.payload
        state.notice = action.payload.status === 'active'
          ? 'enrollmentSuccess'
          : 'paymentRequiredNotice'
      })
      .addCase(enrollInCourse.rejected, (state, action) => {
        state.enrolling = false
        state.enrollError = action.error.message || 'Unable to enroll in this course.'
      })
  },
})

export default coursePageSlice.reducer
