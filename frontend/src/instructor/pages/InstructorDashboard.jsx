import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import CourseForm from '../components/CourseForm'
import InstructorSidebar from '../components/InstructorSidebar'
import CourseManagement from '../components/CourseManagement'
import InstructorHeaderTools from '../components/InstructorHeaderTools'
import { InstructorSettingsBar, InstructorThemeToggle } from '../components/InstructorSettingsBar'
import SignOutButton from '../../auth/SignOutButton'
import Pagination from '../../components/Pagination'

function statusLabel(status, t) {
  return t(`status_${status}`, { defaultValue: status })
}

export default function InstructorDashboard({ mode = 'courses' }) {
  const { t } = useTranslation()
  const [courses, setCourses] = useState([])
  const [summary, setSummary] = useState(null)
  const [coursesPage, setCoursesPage] = useState(1)
  const [coursePages, setCoursePages] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [account, setAccount] = useState(null)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCourseForm, setShowCourseForm] = useState(false)
  const [managedCourse, setManagedCourse] = useState(null)
  const [inlineCourse, setInlineCourse] = useState(null)
  const [notice, setNotice] = useState('')

  const loadDashboard = useCallback(async (requestedPage = coursesPage) => {
    try {
      const session = apiData(await apiRequest('/api/v1/session'))
      if (session.role !== 'instructor') throw new Error(t('instructorAccessRequired'))
      if (session.approval_status !== 'approved' || session.status !== 'active') throw new Error(t('instructorApprovalRequired'))
      setAccount(session)
      const [courseResult, categoryResult, summaryResult] = await Promise.all([
        apiRequest(`/api/v1/courses?per_page=10&page=${requestedPage}&sort=date&direction=desc`),
        apiRequest('/api/v1/categories?per_page=100&status=active'),
        apiRequest('/api/v1/instructor/dashboard-summary'),
      ])
      setCourses(apiData(courseResult) || [])
      setCoursePages({ current_page: courseResult.current_page || 1, last_page: courseResult.last_page || 1, total: courseResult.total || 0 })
      setSummary(apiData(summaryResult))
      setCategories(apiData(categoryResult) || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [coursesPage, t])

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

  function createdCourse(course) {
    setCourses((current) => [{ ...course, lessons_count: 0 }, ...current])
    setShowCourseForm(false)
    setNotice(t('courseCreatedNotice'))
    setSummary((current) => current ? { ...current, courses: { ...current.courses, total: current.courses.total + 1, drafts: current.courses.drafts + 1 } } : current)
  }

  function updateCourse(course) {
    setCourses((current) => current.map((item) => item.id === course.id ? { ...item, ...course } : item))
  }

  async function removeCourse(course) {
    if (!window.confirm(t('confirmDeleteCourse'))) return
    try {
      await apiRequest(`/api/v1/courses/${course.id}`, { method: 'DELETE' })
      setCourses((current) => current.filter((item) => item.id !== course.id))
      setSummary((current) => current ? { ...current, courses: { ...current.courses, total: Math.max(0, current.courses.total - 1), drafts: Math.max(0, current.courses.drafts - Number(course.status === 'draft')), published: Math.max(0, current.courses.published - Number(course.status === 'published')) } } : current)
      setNotice(t('courseDeletedNotice'))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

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
            <div><p className="eyebrow">{t('instructorWorkspace')}</p><h1>{mode === 'lessons' ? t('lessons') : mode === 'quizzes' ? t('quizzes') : t('myCourses')}</h1><p className="page-subtitle">{mode === 'lessons' ? t('lessonLibrarySubtitle') : mode === 'quizzes' ? t('quizLibrarySubtitle') : t('instructorSubtitle')}</p></div>
            {mode === 'courses' && <button className="button button-primary" type="button" onClick={() => { setShowCourseForm(true); setManagedCourse(null) }}><span aria-hidden="true">+</span>{t('createCourse')}</button>}
          </section>

          {notice && <p className="notice-banner" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label={t('dismiss')}>×</button></p>}

          <section className="metric-grid" aria-label={t('courseSummary')}>
            <article className="metric-card"><span className="metric-icon">♫</span><div><span className="metric-label">{t('totalCourses')}</span><strong>{loading ? '—' : counts.all}</strong><small>{t('allYourCourses')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-sand">◉</span><div><span className="metric-label">{t('publishedCourses')}</span><strong>{loading ? '—' : counts.published}</strong><small>{t('visibleToLearners')}</small></div></article>
            <article className="metric-card"><span className="metric-icon metric-icon-rose">◷</span><div><span className="metric-label">{t('draftCourses')}</span><strong>{loading ? '—' : counts.drafts}</strong><small>{t('inProgressCourses')}</small></div></article>
          </section>

          {showCourseForm && <CourseForm categories={categories} onCreated={createdCourse} onCancel={() => setShowCourseForm(false)} />}

          <section className="section-block" id="my-courses">
            <div className="section-heading"><div><p className="eyebrow">{t('yourTeaching')}</p><h2>{t('myCourses')}</h2></div><span className="section-count">{loading ? '—' : counts.all} {t('coursesCount')}</span></div>
            {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" onClick={refreshDashboard} type="button">{t('tryAgain')}</button></div>}
            {loading && <div className="loading-panel" role="status">{t('loadingCourses')}</div>}
            {!loading && !error && courses.length === 0 && <div className="empty-panel"><span className="empty-icon">♫</span><h3>{t('noCoursesYet')}</h3><p>{t('noCoursesDescription')}</p><button className="button button-primary" onClick={() => setShowCourseForm(true)} type="button">{t('createFirstCourse')}</button></div>}
            {!loading && !error && courses.length > 0 && (
              <div className="course-grid">
                {courses.map((course) => (
                  <article className="course-card" key={course.id}>
                    <div className="course-art" style={course.thumbnail ? { backgroundImage: `linear-gradient(0deg, rgb(0 31 52 / 62%), transparent), url("${course.thumbnail}")` } : undefined}>
                      <span className="course-category">{course.category?.name || t('musicCourse')}</span>
                      <span className={`status-pill status-${course.status}`}>{statusLabel(course.status, t)}</span>
                      {!course.thumbnail && <span className="course-note" aria-hidden="true">♫</span>}
                    </div>
                    <div className="course-card-body">
                      <div className="course-meta"><span>{t(`level_${course.level}`, { defaultValue: course.level })}</span><span>{Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}</span></div>
                      <h3>{course.title}</h3>
                      <p className="course-description">{course.description}</p>
                      <div className="course-card-footer"><span className="course-lessons">♬ {course.lessons_count ?? '—'} {t('lessons')}</span><button className="button button-soft" type="button" onClick={() => mode === 'courses' ? setManagedCourse(course) : setInlineCourse(course)}>{mode === 'lessons' ? t('viewLessons') : mode === 'quizzes' ? t('createQuiz') : t('manageCourse')}</button></div>
                      {mode === 'courses' && <div className="course-card-actions"><button className="text-button" type="button" onClick={() => setManagedCourse(course)}>{t('editCourse')}</button><button className="text-button danger-text" type="button" onClick={() => void removeCourse(course)}>{t('deleteCourse')}</button></div>}
                    </div>
                  </article>
                ))}
              </div>
            )}
            <Pagination currentPage={coursePages.current_page} lastPage={coursePages.last_page} total={coursePages.total} onPageChange={setCoursesPage} />
          </section>

          {inlineCourse && mode !== 'courses' && <section className="section-block instructor-inline-course"><div className="section-heading"><h2>{inlineCourse.title}</h2><button className="button button-outline" type="button" onClick={() => setInlineCourse(null)}>{t('backToCourses')}</button></div><CourseManagement key={inlineCourse.id} course={inlineCourse} categories={categories} initialSection={mode === 'quizzes' ? 'quizzes' : 'lessons'} embedded onClose={() => setInlineCourse(null)} onCourseUpdated={updateCourse} onCourseDeleted={(id) => setCourses((current) => current.filter((course) => course.id !== id))} /></section>}
          {managedCourse && mode === 'courses' && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setManagedCourse(null) }}><div className="modal-panel wide-modal" role="dialog" aria-modal="true" aria-label={t('courseManagement')}><CourseManagement course={managedCourse} categories={categories} onClose={() => setManagedCourse(null)} onCourseUpdated={updateCourse} onCourseDeleted={(id) => setCourses((current) => current.filter((course) => course.id !== id))} /></div></div>}
        </div>
      </main>
    </div>
  )
}
