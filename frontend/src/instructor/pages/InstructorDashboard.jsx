import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import CourseForm from '../components/CourseForm'
import InstructorSidebar from '../components/InstructorSidebar'
import LessonForm from '../components/LessonForm'

function statusLabel(status, t) {
  return t(`status_${status}`, { defaultValue: status })
}

export default function InstructorDashboard() {
  const { t } = useTranslation()
  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCourseForm, setShowCourseForm] = useState(false)
  const [lessonCourse, setLessonCourse] = useState(null)
  const [notice, setNotice] = useState('')

  const loadDashboard = useCallback(async () => {
    try {
      const session = apiData(await apiRequest('/api/v1/session'))
      if (session.role !== 'instructor') throw new Error(t('instructorAccessRequired'))
      if (session.approval_status !== 'approved' || session.status !== 'active') throw new Error(t('instructorApprovalRequired'))
      const [courseResult, categoryResult] = await Promise.all([
        apiRequest('/api/v1/courses?per_page=50&sort=date&direction=desc'),
        apiRequest('/api/v1/categories?per_page=100&status=active'),
      ])
      setCourses(apiData(courseResult) || [])
      setCategories(apiData(categoryResult) || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void loadDashboard() }, 0)
    return () => window.clearTimeout(initialLoad)
  }, [loadDashboard])

  function refreshDashboard() {
    setLoading(true)
    setError('')
    void loadDashboard()
  }

  const counts = useMemo(() => ({
    all: courses.length,
    published: courses.filter((course) => course.status === 'published').length,
    drafts: courses.filter((course) => course.status === 'draft').length,
  }), [courses])

  function createdCourse(course) {
    setCourses((current) => [course, ...current])
    setShowCourseForm(false)
    setNotice(t('courseCreatedNotice'))
  }

  return (
    <div className="dashboard-app">
      <InstructorSidebar />
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumb"><span>{t('workspace')}</span><span aria-hidden="true">/</span><strong>{t('instructorDashboard')}</strong></div>
          <div className="topbar-actions"><a className="role-switch" href="/admin">{t('adminDashboard')} <span aria-hidden="true">↗</span></a><span className="avatar avatar-instructor">د</span></div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div><p className="eyebrow">{t('instructorWorkspace')}</p><h1>{t('welcomeInstructor')}</h1><p className="page-subtitle">{t('instructorSubtitle')}</p></div>
            <button className="button button-primary" type="button" onClick={() => { setShowCourseForm(true); setLessonCourse(null) }}><span aria-hidden="true">+</span>{t('createCourse')}</button>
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
                      <div className="course-card-footer"><span className="course-lessons">♬ {course.lessons_count ?? '—'} {t('lessons')}</span><button className="button button-soft" type="button" onClick={() => setLessonCourse(course)}>{t('addLesson')} <span aria-hidden="true">+</span></button></div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {lessonCourse && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLessonCourse(null) }}><div className="modal-panel" role="dialog" aria-modal="true" aria-label={t('addLesson')}><LessonForm course={lessonCourse} nextOrder={(lessonCourse.lessons_count || 0) + 1} onCancel={() => setLessonCourse(null)} onCreated={() => { setLessonCourse(null); setNotice(t('lessonCreatedNotice')); void loadDashboard() }} /></div></div>}
        </div>
      </main>
    </div>
  )
}
