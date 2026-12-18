import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { apiData, apiRequest } from '../../api/client'
import { courseUpdated, fetchCourses } from '../../courses/coursesSlice'
import { fetchInstructorDashboard } from '../instructorSlice'
import CourseForm from '../components/CourseForm'
import InstructorCourseCard from '../../courses/InstructorCourseCard'
import CourseModal from '../../courses/CourseModal'
import InstructorSidebar from '../components/InstructorSidebar'
import CourseManagement from '../components/CourseManagement'
import InstructorHeaderTools from '../components/InstructorHeaderTools'
import { InstructorSettingsBar, InstructorThemeToggle } from '../components/InstructorSettingsBar'
import SignOutButton from '../../auth/SignOutButton'
import Pagination from '../../components/Pagination'

export default function InstructorDashboard({ mode = 'courses' }) {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const { items: courses, pagination: coursePages } = useSelector((state) => state.courses)
  const { summary, account } = useSelector((state) => state.instructorDashboard)
  const [coursesPage, setCoursesPage] = useState(1)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCourseForm, setShowCourseForm] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [formSaving, setFormSaving] = useState(false)
  const [managedCourse, setManagedCourse] = useState(null)
  const [inlineCourse, setInlineCourse] = useState(null)
  const [notice, setNotice] = useState('')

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
      if (event.key === 'Escape') setManagedCourse(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [managedCourse])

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

  function createdCourse() {
    setShowCourseForm(false)
    setNotice(t('courseCreatedNotice'))
    if (coursesPage !== 1) {
      setCoursesPage(1)
    } else {
      void loadDashboard(1)
    }
  }

  function updateCourse(course) {
    const previous = courses.find((item) => item.id === course.id)
    dispatch(courseUpdated(course))
    if (previous && previous.status !== course.status) void refreshSummary()
  }

  async function refreshSummary() {
    try {
      await dispatch(fetchInstructorDashboard()).unwrap()
    } catch (requestError) {
      setNotice(requestError)
    }
  }

  function editedCourse(course) {
    updateCourse(course)
    setEditingCourse(null)
  }

  function closeCreateForm() {
    setShowCourseForm(false)
    void loadDashboard(coursesPage)
  }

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
    if (courses.length === 1 && coursesPage > 1) {
      setCoursesPage(coursesPage - 1)
    } else {
      void loadDashboard(coursesPage)
    }
  }

  const isSummaryPage = mode === 'overview' || mode === 'analytics'
  const title = mode === 'overview' ? t('instructorOverviewTitle')
    : mode === 'analytics' ? t('instructorAnalyticsTitle')
      : mode === 'lessons' ? t('lessons')
        : mode === 'quizzes' ? t('quizzes') : t('myCourses')

  return (
    <div className="workspace-shell dashboard-app instructor-course-shell instructor-layout">
      <InstructorSidebar account={account} />
      <main className="workspace-main dashboard-main">
        <InstructorSettingsBar />
        <header className="workspace-topbar dashboard-topbar">
          <div className="breadcrumb"><span>{t('workspace')}</span><span aria-hidden="true">/</span><strong>{t('instructorDashboard')}</strong></div>
          <div className="topbar-actions"><a className="button button-primary schedule-meeting-shortcut" href="/instructor/agenda">{t('createOnlineMeeting')}</a><a className="role-switch" href="/admin">{t('adminDashboard')} <span aria-hidden="true">↗</span></a><InstructorHeaderTools controlsOnly /><InstructorThemeToggle /><SignOutButton role="instructor" /><span className="avatar avatar-instructor">د</span></div>
        </header>

        <div className="workspace-content dashboard-content">
          <section className="welcome-row">
            <div><p className="eyebrow">{t('instructorWorkspace')}</p><h1>{title}</h1><p className="page-subtitle">{isSummaryPage ? t(mode === 'analytics' ? 'instructorAnalyticsSubtitle' : 'instructorOverviewSubtitle') : mode === 'lessons' ? t('lessonLibrarySubtitle') : mode === 'quizzes' ? t('quizLibrarySubtitle') : t('instructorSubtitle')}</p></div>
            {mode === 'courses' && <button className="button button-primary" type="button" onClick={() => { setShowCourseForm(true); setManagedCourse(null) }}><span aria-hidden="true">+</span>{t('createCourse')}</button>}
            {mode === 'overview' && <a className="button button-primary" href="/instructor/courses">{t('manageCourses')}</a>}
          </section>

          {notice && <p className="notice-banner" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label={t('dismiss')}>×</button></p>}

          {isSummaryPage ? <section className="metric-grid instructor-summary-grid" aria-label={t('courseSummary')}>
            <article className="metric-card"><span className="metric-icon">♫</span><div><span className="metric-label">{t('totalCourses')}</span><strong>{loading ? '—' : counts.all}</strong><small>{t('allYourCourses')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-sand">♙</span><div><span className="metric-label">{t('activeLearners')}</span><strong>{loading ? '—' : summary?.active_learners ?? 0}</strong><small>{t('enrolledInYourCourses')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-rose">◉</span><div><span className="metric-label">{t('courseCompletion')}</span><strong>{loading ? '—' : `${summary?.course_completion ?? 0}%`}</strong><small>{t('completedLessonProgress')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-sand">★</span><div><span className="metric-label">{t('averageRating')}</span><strong>{loading ? '—' : summary?.average_rating ?? t('noRatings')}</strong><small>{t('basedOnLearnerReviews')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-rose">▦</span><div><span className="metric-label">{t('upcomingMeetings')}</span><strong>{loading ? '—' : summary?.upcoming_meetings ?? 0}</strong><small>{t('scheduledOnlineSessions')}</small></div></article>
          </section> : <section className="metric-grid" aria-label={t('courseSummary')}>
            <article className="metric-card"><span className="metric-icon">♫</span><div><span className="metric-label">{t('totalCourses')}</span><strong>{loading ? '—' : counts.all}</strong><small>{t('allYourCourses')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-sand">◉</span><div><span className="metric-label">{t('publishedCourses')}</span><strong>{loading ? '—' : counts.published}</strong><small>{t('visibleToLearners')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-rose">◷</span><div><span className="metric-label">{t('draftCourses')}</span><strong>{loading ? '—' : counts.drafts}</strong><small>{t('inProgressCourses')}</small></div></article>
          </section>}

          {mode === 'analytics' && <section className="dashboard-trend-panel"><div className="section-heading"><div><p className="eyebrow">{t('platformAnalytics')}</p><h2>{t('enrollmentsLastSevenDays')}</h2></div></div>{loading ? <p role="status">{t('loadingAnalytics')}</p> : <div className="enrollment-trend-bars">{(summary?.enrollments_last_7_days || []).map((day) => {
            const peak = Math.max(1, ...(summary?.enrollments_last_7_days || []).map((item) => item.count))
            const label = new Intl.DateTimeFormat(document.documentElement.lang === 'ar' ? 'ar' : 'en', { weekday: 'short' }).format(new Date(`${day.date}T12:00:00`))
            return <div className="enrollment-trend-day" key={day.date}><strong>{day.count}</strong><span style={{ height: `${Math.max(8, Math.round((day.count / peak) * 105))}px` }} /><small>{label}</small></div>
          })}</div>}</section>}

          {showCourseForm && (
            <CourseModal title={t('newCourse')} onClose={closeCreateForm} busy={formSaving}>
              <CourseForm categories={categories} onCreated={createdCourse} onCancel={closeCreateForm} onSavingChange={setFormSaving} />
            </CourseModal>
          )}
          {editingCourse && (
            <CourseModal title={t('editCourse')} onClose={() => setEditingCourse(null)} busy={formSaving}>
              <CourseForm categories={categories} initialValue={editingCourse}
                onCreated={editedCourse} onCancel={() => setEditingCourse(null)} onSavingChange={setFormSaving} />
            </CourseModal>
          )}

          <section className="section-block" id="my-courses">
            <div className="section-heading"><div><p className="eyebrow">{t(isSummaryPage ? 'coursePerformance' : 'yourTeaching')}</p><h2>{t('myCourses')}</h2></div><span className="section-count">{loading ? '—' : counts.all} {t('coursesCount')}</span></div>
            {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" onClick={refreshDashboard} type="button">{t('tryAgain')}</button></div>}
            {loading && <div className="loading-panel" role="status">{t('loadingCourses')}</div>}
            {!loading && !error && courses.length === 0 && <div className="empty-panel"><span className="empty-icon">♫</span><h3>{t('noCoursesYet')}</h3><p>{t('noCoursesDescription')}</p><button className="button button-primary" onClick={() => setShowCourseForm(true)} type="button">{t('createFirstCourse')}</button></div>}
            {!loading && !error && courses.length > 0 && (
              <div className="course-grid">
                {courses.map((course) => (
                  <InstructorCourseCard
                    key={course.id}
                    course={course}
                    mode={mode}
                    onManage={(item) => mode === 'courses' ? setManagedCourse(item) : setInlineCourse(item)}
                    onEdit={setEditingCourse}
                    onDelete={(item) => void removeCourse(item)}
                  />
                ))}
              </div>
            )}
            <Pagination currentPage={coursePages.current_page} lastPage={coursePages.last_page} total={coursePages.total} onPageChange={setCoursesPage} />
          </section>

          {inlineCourse && mode !== 'courses' && <section className="section-block instructor-inline-course"><div className="section-heading"><h2>{inlineCourse.title}</h2><button className="button button-outline" type="button" onClick={() => setInlineCourse(null)}>{t('backToCourses')}</button></div><CourseManagement course={inlineCourse} categories={categories} initialSection={mode === 'quizzes' ? 'quizzes' : 'lessons'} embedded onClose={() => setInlineCourse(null)} onCourseUpdated={updateCourse} onCourseDeleted={courseDeleted} /></section>}
          {managedCourse && mode === 'courses' && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setManagedCourse(null) }}><div className="modal-panel wide-modal" role="dialog" aria-modal="true" aria-label={t('courseManagement')}><CourseManagement course={managedCourse} categories={categories} onClose={() => setManagedCourse(null)} onCourseUpdated={updateCourse} onCourseDeleted={courseDeleted} /></div></div>}
        </div>
      </main>
    </div>
  )
}
