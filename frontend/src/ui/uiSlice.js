import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '../api/client'
import { fetchCurrentAccount } from '../auth/authSlice'

export const initializeApplication = createAsyncThunk(
  'ui/initializeApplication',
  async (_, { dispatch, rejectWithValue }) => {
    await dispatch(fetchCurrentAccount())
    try {
      const preference = await apiRequest('/api/preferences/locale')
      return preference.authenticated && ['ar', 'en'].includes(preference.locale)
        ? preference.locale
        : 'ar'
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

export const updateLocale = createAsyncThunk(
  'ui/updateLocale',
  async (locale, { dispatch, rejectWithValue }) => {
    try {
      dispatch(setLocale(locale))
      await apiRequest('/api/preferences/locale', { method: 'PUT', body: { locale } })
      return locale
    } catch (error) {
      return rejectWithValue(error.message)
    }
  },
)

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    locale: 'ar',
    theme: 'light',
    learningMode: 'advanced',
    activeQuizId: null,
    instructorApplication: null,
    studentMenuOpen: false,
    activeConversation: null,
    learningEditor: { lesson: null, nextOrder: 1 },
    practiceInstrument: 'none',
    practiceOctave: 4,
    courseWorkspace: null,
    lastCourseDeletedId: null,
    courseFormContext: null,
    courseFormSaving: false,
    instructorCoursesPage: 1,
    lessonFormContext: null,
    materialLessonId: null,
    quizWorkspace: null,
    initialized: false,
    localeSyncError: '',
  },
  reducers: {
    setLocale(state, action) {
      if (['ar', 'en'].includes(action.payload)) state.locale = action.payload
    },
    setTheme(state, action) {
      state.theme = action.payload === 'dark' ? 'dark' : 'light'
    },
    setLearningMode(state, action) {
      if (['kids', 'teen', 'advanced', 'adult'].includes(action.payload)) {
        state.learningMode = action.payload
      }
    },
    setActiveQuizId(state, action) {
      state.activeQuizId = action.payload ? Number(action.payload) : null
    },
    setInstructorApplication(state, action) {
      state.instructorApplication = action.payload
    },
    setStudentMenuOpen(state, action) {
      state.studentMenuOpen = Boolean(action.payload)
    },
    setActiveConversation(state, action) {
      state.activeConversation = action.payload || null
    },
    setLearningEditor(state, action) {
      state.learningEditor = action.payload
    },
    setLearningPractice(state, action) {
      state.practiceInstrument = action.payload.instrument || 'none'
      state.practiceOctave = Number(action.payload.octave) || 4
    },
    setCourseWorkspace(state, action) {
      state.courseWorkspace = { lessons: [], lessonPages: { current_page: 1, last_page: 1, total: 0 }, ...action.payload }
      state.lastCourseDeletedId = null
    },
    setWorkspaceLessons(state, action) {
      if (!state.courseWorkspace) return
      state.courseWorkspace.lessons = action.payload.items
      state.courseWorkspace.lessonPages = action.payload.pagination
    },
    removeWorkspaceLesson(state, action) {
      if (!state.courseWorkspace) return
      state.courseWorkspace.lessons = state.courseWorkspace.lessons.filter((lesson) => lesson.id !== action.payload)
      const total = Math.max(0, state.courseWorkspace.lessonPages.total - 1)
      state.courseWorkspace.lessonPages = { ...state.courseWorkspace.lessonPages, total, last_page: Math.max(1, Math.ceil(total / 10)) }
    },
    saveWorkspaceLesson(state, action) {
      if (!state.courseWorkspace) return
      const { lesson, creating } = action.payload
      const current = state.courseWorkspace.lessons
      state.courseWorkspace.lessons = creating
        ? [...current, lesson]
        : current.map((item) => item.id === lesson.id ? lesson : item)
      if (creating) {
        const total = state.courseWorkspace.lessonPages.total + 1
        state.courseWorkspace.lessonPages = { ...state.courseWorkspace.lessonPages, total, last_page: Math.max(state.courseWorkspace.lessonPages.last_page, Math.ceil(total / 10)) }
        state.courseWorkspace.course.lessons_count = (state.courseWorkspace.course.lessons_count || 0) + 1
      }
    },
    setCourseFormContext(state, action) {
      state.courseFormContext = action.payload
    },
    clearCourseFormContext(state) {
      state.courseFormContext = null
      state.courseFormSaving = false
    },
    setCourseFormSaving(state, action) {
      state.courseFormSaving = Boolean(action.payload)
    },
    setInstructorCoursesPage(state, action) {
      state.instructorCoursesPage = Math.max(1, Number(action.payload) || 1)
    },
    setLessonFormContext(state, action) {
      state.lessonFormContext = action.payload
    },
    setMaterialLessonId(state, action) {
      state.materialLessonId = action.payload || null
    },
    setQuizWorkspace(state, action) {
      state.quizWorkspace = action.payload
    },
    clearQuizWorkspace(state) {
      state.quizWorkspace = null
    },
    setCourseWorkspaceEditing(state, action) {
      if (state.courseWorkspace) state.courseWorkspace.editingCourse = Boolean(action.payload)
    },
    updateCourseWorkspace(state, action) {
      if (state.courseWorkspace) state.courseWorkspace.course = { ...state.courseWorkspace.course, ...action.payload }
    },
    clearCourseWorkspace(state) {
      state.courseWorkspace = null
      state.lessonFormContext = null
      state.materialLessonId = null
      state.quizWorkspace = null
    },
    clearCourseDeletedMarker(state) {
      state.lastCourseDeletedId = null
    },
    markCourseWorkspaceDeleted(state, action) {
      state.lastCourseDeletedId = action.payload
      state.courseWorkspace = null
      state.lessonFormContext = null
      state.materialLessonId = null
      state.quizWorkspace = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeApplication.fulfilled, (state, action) => {
        state.locale = action.payload
        state.initialized = true
      })
      .addCase(initializeApplication.rejected, (state) => {
        state.initialized = true
      })
      .addCase(updateLocale.pending, (state) => {
        state.localeSyncError = ''
      })
      .addCase(updateLocale.rejected, (state, action) => {
        state.localeSyncError = action.payload || action.error.message || ''
      })
  },
})

export const { setLocale, setTheme, setLearningMode, setActiveQuizId, setInstructorApplication, setStudentMenuOpen, setActiveConversation, setLearningEditor, setLearningPractice, setInstructorCoursesPage, setWorkspaceLessons, removeWorkspaceLesson, saveWorkspaceLesson, setCourseWorkspace, setCourseFormContext, clearCourseFormContext, setCourseFormSaving, setLessonFormContext, setMaterialLessonId, setQuizWorkspace, clearQuizWorkspace, setCourseWorkspaceEditing, updateCourseWorkspace, clearCourseWorkspace, clearCourseDeletedMarker, markCourseWorkspaceDeleted } = uiSlice.actions
export default uiSlice.reducer
