import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { apiData, apiRequest } from '../../api/client'
import { fetchCourses } from '../../courses/coursesSlice'
import { fetchInstructorDashboard } from '../instructorSlice'
import TeachingPlanner from '../components/TeachingPlanner'
import CourseForm from '../components/CourseForm'
import { renderCourseModal, useCourseModalBehavior } from '../../courses/CourseModal'
import CourseManagement from '../components/CourseManagement'
import { renderInstructorCourseTable } from '../components/InstructorCourseTable'
import { renderInstructorPageLayout } from '../components/InstructorPageLayout'
import { renderPagination } from '../../components/Pagination'
import { clearCourseFormContext, clearCourseWorkspace, setCourseFormContext, setCourseWorkspace, setInstructorCoursesPage } from '../../ui/uiSlice'

export default function InstructorDashboard() {
  const route = window.location.pathname.replace(/\/$/, '')
  const mode = route === '/instructor' ? 'overview' : route.split('/')[2] || 'courses'
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const { items: courses, pagination: coursePages } = useSelector((state) => state.courses)
  const { account, summary } = useSelector((state) => state.instructorDashboard)
  const courseWorkspace = useSelector((state) => state.ui.courseWorkspace)
  const courseFormContext = useSelector((state) => state.ui.courseFormContext)
  const formSaving = useSelector((state) => state.ui.courseFormSaving)
  const coursesPage = useSelector((state) => state.ui.instructorCoursesPage)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const managedCourse = courseWorkspace?.source === 'instructor' ? courseWorkspace.course : null
  const closeAnyModal = useCallback(() => {
    dispatch(clearCourseFormContext())
    dispatch(clearCourseWorkspace())
  }, [dispatch])
  useCourseModalBehavior(closeAnyModal, formSaving, Boolean(courseFormContext || managedCourse))

  const loadDashboard = useCallback(async (requestedPage = coursesPage) => {
    setLoading(true)
    setError('')
    try {
      const [, , categoryResult] = await Promise.all([
        dispatch(fetchInstructorDashboard()).unwrap(),
        dispatch(fetchCourses(`per_page=10&page=${requestedPage}&sort=date&direction=desc`)).unwrap(),
        apiRequest('/api/v1/categories?per_page=100&status=active'),
      ])
      setCategories(apiData(categoryResult) || [])
    } catch (requestError) {
      const message = typeof requestError === 'string' ? requestError : requestError?.message || t('dashboardLoadError')
      if (message.toLowerCase().includes('unauthenticated') || message.toLowerCase().includes('sign in with an instructor')) {
        window.location.replace('/instructor/login')
        return
      }
      if (message.toLowerCase().includes('must be approved and active')) {
        window.location.replace('/instructor/pending')
        return
      }
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [coursesPage, dispatch, t])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void loadDashboard(coursesPage) }, 0)
    return () => window.clearTimeout(initialLoad)
  }, [coursesPage, loadDashboard])

  useEffect(() => {
    if (!managedCourse) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') closeAnyModal()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [closeAnyModal, managedCourse])

  function refreshDashboard() {
    setLoading(true)
    setError('')
    void loadDashboard(coursesPage)
  }

  const counts = useMemo(() => ({
    all: summary?.courses?.total ?? coursePages.total,
    published: summary?.courses?.published ?? 0,
    drafts: summary?.courses?.drafts ?? 0,
  }), [coursePages.total, summary])

  async function removeCourse(course) {
    if (!window.confirm(t('confirmDeleteCourse'))) return
    try {
      await apiRequest(`/api/v1/courses/${course.id}`, { method: 'DELETE' })
      courseDeleted()
      setNotice(t('courseDeletedNotice'))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function courseDeleted() {
    if (courses.length === 1 && coursesPage > 1) dispatch(setInstructorCoursesPage(coursesPage - 1))
    else void loadDashboard(coursesPage)
  }

  function openCourseManagement(course) {
    const initialSection = mode === 'quizzes' ? 'quizzes' : 'lessons'
    dispatch(setCourseWorkspace({ course, categories, initialSection, source: 'instructor', embedded: false }))
  }

  const isSummaryPage = mode === 'overview' || mode === 'analytics'
  const title = mode === 'overview' ? t('instructorOverviewTitle')
    : mode === 'analytics' ? t('instructorAnalyticsTitle')
      : mode === 'lessons' ? t('lessons')
        : mode === 'quizzes' ? t('quizzes') : t('myCourses')
  const page = mode === 'overview' ? t('dashboard')
    : mode === 'analytics' ? t('instructorAnalyticsTitle')
      : mode === 'lessons' ? t('lessons')
        : mode === 'quizzes' ? t('quizzes') : t('myCourses')
  const description = isSummaryPage ? t(mode === 'analytics' ? 'instructorAnalyticsSubtitle' : 'instructorOverviewSubtitle')
    : mode === 'lessons' ? t('lessonLibrarySubtitle')
      : mode === 'quizzes' ? t('quizLibrarySubtitle') : t('instructorSubtitle')
  const headingAction = mode === 'courses'
    ? <button className="button button-primary" type="button" onClick={() => { dispatch(clearCourseWorkspace()); dispatch(setCourseFormContext({ source: 'dashboard', categories, initialValue: null })) }}><span aria-hidden="true">+</span>{t('createCourse')}</button>
    : mode === 'overview' ? <a className="button button-primary" href="/instructor/courses">{t('manageCourses')}</a> : null
  const trendDays = summary?.enrollments_last_7_days || []
  const peakEnrollment = Math.max(1, ...trendDays.map((day) => day.count))

  return renderInstructorPageLayout(<>
      {account && (mode === 'overview' || mode === 'courses') && (
        <TeachingPlanner key={account.id} accountId={account.id} categories={categories}
          firstCourse={!loading && counts.all === 0} />
      )}
      {notice && <p className="notice-banner" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label={t('dismiss')}>×</button></p>}

      {isSummaryPage ? <section className="metric-grid instructor-summary-grid" aria-label={t('courseSummary')}>
        <article className="metric-card"><span className="metric-icon" aria-hidden="true">♫</span><div><span className="metric-label">{t('totalCourses')}</span><strong>{loading ? '—' : counts.all}</strong><small>{t('allYourCourses')}</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon-sand" aria-hidden="true">♧</span><div><span className="metric-label">{t('activeLearners')}</span><strong>{loading ? '—' : summary?.active_learners ?? 0}</strong><small>{t('enrolledInYourCourses')}</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon-rose" aria-hidden="true">◉</span><div><span className="metric-label">{t('courseCompletion')}</span><strong>{loading ? '—' : `${summary?.course_completion ?? 0}%`}</strong><small>{t('completedLessonProgress')}</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon-sand" aria-hidden="true">★</span><div><span className="metric-label">{t('averageRating')}</span><strong>{loading ? '—' : summary?.average_rating == null ? t('noRatingData') : `${Number(summary.average_rating).toFixed(1)} / 5`}</strong><small>{t('ratingOutOfFiveStars')}</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon-rose" aria-hidden="true">▦</span><div><span className="metric-label">{t('upcomingMeetings')}</span><strong>{loading ? '—' : summary?.upcoming_meetings ?? 0}</strong><small>{t('scheduledOnlineSessions')}</small></div></article>
      </section> : <section className="metric-grid" aria-label={t('courseSummary')}>
        <article className="metric-card"><span className="metric-icon" aria-hidden="true">♫</span><div><span className="metric-label">{t('totalCourses')}</span><strong>{loading ? '—' : counts.all}</strong><small>{t('allYourCourses')}</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon-sand" aria-hidden="true">◉</span><div><span className="metric-label">{t('publishedCourses')}</span><strong>{loading ? '—' : counts.published}</strong><small>{t('visibleToLearners')}</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon-rose" aria-hidden="true">◷</span><div><span className="metric-label">{t('draftCourses')}</span><strong>{loading ? '—' : counts.drafts}</strong><small>{t('inProgressCourses')}</small></div></article>
      </section>}

      {isSummaryPage && <div className="dashboard-charts-grid">
        <section className="dashboard-trend-panel" aria-labelledby="instructor-enrollment-chart-title">
          <div className="section-heading"><div><p className="eyebrow">{t('coursePerformance')}</p><h2 id="instructor-enrollment-chart-title">{t('enrollmentsLastSevenDays')}</h2></div></div>
          {loading ? <p role="status">{t('loadingAnalytics')}</p> : <div className="enrollment-trend-bars" role="img" aria-label={t('enrollmentsLastSevenDays')}>
            {trendDays.map((day) => {
              const label = new Intl.DateTimeFormat(i18n.resolvedLanguage === 'ar' ? 'ar-JO' : 'en-US', { weekday: 'short' }).format(new Date(`${day.date}T12:00:00`))
              return <div className="enrollment-trend-day" key={day.date}><strong>{day.count}</strong><span style={{ height: `${Math.max(8, Math.round((day.count / peakEnrollment) * 105))}px` }} /><small>{label}</small></div>
            })}
          </div>}
        </section>
        {mode === 'overview' && <section className="dashboard-trend-panel instructor-course-status-chart" aria-labelledby="instructor-course-status-title">
          <div className="section-heading"><div><p className="eyebrow">{t('coursePerformance')}</p><h2 id="instructor-course-status-title">{t('courseStatusSummary')}</h2></div></div>
          {loading ? <p role="status">{t('loadingAnalytics')}</p> : <div className="course-status-chart">
            {[
              { label: t('publishedCourses'), value: counts.published, className: 'published' },
              { label: t('draftCourses'), value: counts.drafts, className: 'draft' },
            ].map((item) => <div className="course-status-row" key={item.className}>
              <div><span>{item.label}</span><strong>{item.value}</strong></div>
              <div className="course-status-track"><span className={item.className} style={{ width: `${counts.all ? Math.round((item.value / counts.all) * 100) : 0}%` }} /></div>
            </div>)}
          </div>}
        </section>}
      </div>}

      {courseFormContext?.source === 'dashboard' && renderCourseModal(t(courseFormContext.initialValue ? 'editCourse' : 'newCourse'), <CourseForm key={courseFormContext.initialValue?.id || 'new-course'} />, closeAnyModal, formSaving)}

      <section className="section-block" id="my-courses">
        <div className="section-heading"><div><p className="eyebrow">{t(isSummaryPage ? 'coursePerformance' : 'yourTeaching')}</p><h2>{t('myCourses')}</h2></div><span className="section-count">{loading ? '—' : counts.all} {t('coursesCount')}</span></div>
        {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" onClick={refreshDashboard} type="button">{t('tryAgain')}</button></div>}
        {loading && <div className="loading-panel" role="status">{t('loadingCourses')}</div>}
        {!loading && !error && courses.length === 0 && <div className="empty-panel"><span className="empty-icon" aria-hidden="true">♫</span><h3>{t('noCoursesYet')}</h3><p>{t('noCoursesDescription')}</p><button className="button button-primary" onClick={() => { dispatch(clearCourseWorkspace()); dispatch(setCourseFormContext({ source: 'dashboard', categories, initialValue: null })) }} type="button">{t('createFirstCourse')}</button></div>}
        {!loading && !error && courses.length > 0 && renderInstructorCourseTable(courses, mode, openCourseManagement, (item) => dispatch(setCourseFormContext({ source: 'dashboard', categories, initialValue: item })), (item) => void removeCourse(item), t)}
        {renderPagination(coursePages.current_page, coursePages.last_page, coursePages.total, (pageNumber) => dispatch(setInstructorCoursesPage(pageNumber)), t)}
      </section>

      {managedCourse && renderCourseModal(t('courseManagement'), <CourseManagement key={`${managedCourse.id}-${mode}`} />, closeAnyModal, false)}
  </>, page, title, description, headingAction, t)
}
