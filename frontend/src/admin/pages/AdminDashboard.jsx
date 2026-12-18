import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import AdminSidebar from '../components/AdminSidebar'
import SignOutButton from '../../auth/SignOutButton'

export default function AdminDashboard() {
  const { t } = useTranslation()
  const [courses, setCourses] = useState([])
  const [instructors, setInstructors] = useState([])
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [working, setWorking] = useState('')
  const [notice, setNotice] = useState('')
  const [reasons, setReasons] = useState({})

  const loadReviews = useCallback(async () => {
    let session
    try {
      session = apiData(await apiRequest('/api/v1/session'))
    } catch {
      setErrors({ courses: t('adminAccessRequired'), instructors: t('adminAccessRequired') })
      setLoading(false)
      return
    }
    if (session.role !== 'admin') {
      setErrors({ courses: t('adminAccessRequired'), instructors: t('adminAccessRequired') })
      setLoading(false)
      return
    }
    const [courseResult, instructorResult] = await Promise.allSettled([
      apiRequest('/api/v1/courses?status=pending_review&per_page=50&sort=date&direction=asc'),
      apiRequest('/api/v1/instructors?approval_status=pending&per_page=50'),
    ])
    if (courseResult.status === 'fulfilled') setCourses(apiData(courseResult.value) || [])
    else setErrors((current) => ({ ...current, courses: courseResult.reason.message }))
    if (instructorResult.status === 'fulfilled') setInstructors(apiData(instructorResult.value) || [])
    else setErrors((current) => ({ ...current, instructors: instructorResult.reason.message }))
    setLoading(false)
  }, [t])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void loadReviews() }, 0)
    return () => window.clearTimeout(initialLoad)
  }, [loadReviews])

  function refreshReviews() {
    setLoading(true)
    setErrors({})
    void loadReviews()
  }

  async function reviewCourse(course, approve) {
    setWorking(`course-${course.id}`)
    try {
      await apiRequest(`/api/v1/courses/${course.id}/review`, {
        method: 'POST',
        body: { decision: approve ? 'approve' : 'reject', ...(!approve ? { feedback: t('courseRejectionDefault') } : {}) },
      })
      setNotice(t(approve ? 'courseApprovedNotice' : 'courseRejectedNotice', { name: course.title }))
      setCourses((current) => current.filter((item) => item.id !== course.id))
    } catch (requestError) {
      setErrors((current) => ({ ...current, courses: requestError.message }))
    } finally {
      setWorking('')
    }
  }

  async function reviewInstructor(instructor, approve) {
    setWorking(`instructor-${instructor.id}`)
    try {
      const body = { approval_status: approve ? 'approved' : 'rejected' }
      if (!approve && reasons[instructor.id]?.trim()) body.rejection_reason = reasons[instructor.id].trim()
      await apiRequest(`/api/v1/instructors/${instructor.id}`, { method: 'PATCH', body })
      setNotice(t(approve ? 'instructorApprovedNotice' : 'instructorRejectedNotice', { name: instructor.name }))
      setInstructors((current) => current.filter((item) => item.id !== instructor.id))
    } catch (requestError) {
      setErrors((current) => ({ ...current, instructors: requestError.message }))
    } finally {
      setWorking('')
    }
  }

  return (
    <div className="dashboard-app">
      <AdminSidebar />
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumb"><span>{t('administration')}</span><span aria-hidden="true">/</span><strong>{t('adminDashboard')}</strong></div>
          <div className="topbar-actions"><a className="role-switch" href="/instructor">{t('instructorDashboard')} <span aria-hidden="true">↗</span></a><SignOutButton role="admin" /><span className="avatar avatar-admin">م</span></div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div><p className="eyebrow">{t('reviewWorkspace')}</p><h1>{t('welcomeAdmin')}</h1><p className="page-subtitle">{t('adminSubtitle')}</p></div>
            <button className="button button-outline" type="button" onClick={refreshReviews} disabled={loading}><span aria-hidden="true">↻</span>{t('refreshQueue')}</button>
          </section>

          {notice && <p className="notice-banner" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label={t('dismiss')}>×</button></p>}

          <section className="metric-grid admin-metric-grid" aria-label={t('reviewQueueSummary')}>
            <a className="metric-card metric-card-link" href="#course-reviews"><span className="metric-icon">♫</span><div><span className="metric-label">{t('pendingCourses')}</span><strong>{loading ? '—' : courses.length}</strong><small>{t('awaitingCourseReview')}</small></div><span className="metric-arrow" aria-hidden="true">↗</span></a>
            <a className="metric-card metric-card-link" href="#instructor-reviews"><span className="metric-icon metric-icon-sand">♙</span><div><span className="metric-label">{t('pendingInstructors')}</span><strong>{loading ? '—' : instructors.length}</strong><small>{t('awaitingInstructorReview')}</small></div><span className="metric-arrow" aria-hidden="true">↗</span></a>
          </section>

          <section className="section-block review-section" id="course-reviews">
            <div className="section-heading"><div><p className="eyebrow">{t('courseQuality')}</p><h2>{t('pendingCourses')}</h2></div><span className="section-count">{loading ? '—' : courses.length} {t('toReview')}</span></div>
            {errors.courses && <div className="error-panel" role="alert"><span>{errors.courses}</span><button className="button button-outline" onClick={refreshReviews} type="button">{t('tryAgain')}</button></div>}
            {loading && <div className="loading-panel" role="status">{t('loadingReviewQueue')}</div>}
            {!loading && !errors.courses && courses.length === 0 && <div className="empty-panel compact-empty"><span className="empty-icon">✓</span><h3>{t('allCoursesReviewed')}</h3><p>{t('noPendingCourses')}</p></div>}
            {!errors.courses && courses.length > 0 && (
              <div className="review-list">
                {courses.map((course) => (
                  <article className="review-card" key={course.id}>
                    <div className="review-art">{course.thumbnail ? <img src={course.thumbnail} alt="" /> : <span aria-hidden="true">♫</span>}</div>
                    <div className="review-details">
                      <div className="review-title-row"><div><span className="review-kicker">{course.category?.name || t('musicCourse')}</span><h3>{course.title}</h3></div><span className="status-pill status-pending">{t('status_pending_review')}</span></div>
                      <p className="review-description">{course.description}</p>
                      <div className="review-meta"><span>{t('byInstructor')} <strong>{course.instructor?.name || t('unknownInstructor')}</strong></span><span>{t(`level_${course.level}`, { defaultValue: course.level })}</span><span>{Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}</span></div>
                    </div>
                    <div className="review-actions"><button className="button button-approve" type="button" disabled={Boolean(working)} onClick={() => void reviewCourse(course, true)}>{working === `course-${course.id}` ? t('saving') : t('approve')}</button><button className="button button-reject" type="button" disabled={Boolean(working)} onClick={() => void reviewCourse(course, false)}>{t('reject')}</button></div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="section-block review-section" id="instructor-reviews">
            <div className="section-heading"><div><p className="eyebrow">{t('instructorOnboarding')}</p><h2>{t('instructorApplications')}</h2></div><span className="section-count">{loading ? '—' : instructors.length} {t('toReview')}</span></div>
            {errors.instructors && <div className="error-panel" role="alert"><span>{errors.instructors}</span><button className="button button-outline" onClick={refreshReviews} type="button">{t('tryAgain')}</button></div>}
            {loading && <div className="loading-panel" role="status">{t('loadingReviewQueue')}</div>}
            {!loading && !errors.instructors && instructors.length === 0 && <div className="empty-panel compact-empty"><span className="empty-icon">✓</span><h3>{t('allInstructorsReviewed')}</h3><p>{t('noPendingInstructors')}</p></div>}
            {!errors.instructors && instructors.length > 0 && (
              <div className="instructor-review-grid">
                {instructors.map((instructor) => (
                  <article className="instructor-review-card" key={instructor.id}>
                    <div className="instructor-profile"><span className="avatar instructor-avatar">{instructor.profile_image ? <img src={instructor.profile_image} alt="" /> : instructor.name?.slice(0, 1)}</span><div><h3>{instructor.name}</h3><span>{instructor.email}</span></div><span className="status-pill status-pending">{t('status_pending')}</span></div>
                    <p className="instructor-bio">{instructor.bio || t('noInstructorBio')}</p>
                    <div className="instructor-facts"><span><strong>{instructor.experience_years || 0}</strong> {t('yearsExperience')}</span><span><strong>{instructor.courses_count || 0}</strong> {t('courses')}</span></div>
                    {instructor.qualifications && <p className="qualifications"><span>{t('qualifications')}: </span>{instructor.qualifications}</p>}
                    <label className="field rejection-field"><span>{t('rejectionReasonOptional')}</span><textarea rows="2" value={reasons[instructor.id] || ''} onChange={(event) => setReasons((current) => ({ ...current, [instructor.id]: event.target.value }))} /></label>
                    <div className="instructor-actions"><button className="button button-reject" type="button" disabled={Boolean(working)} onClick={() => void reviewInstructor(instructor, false)}>{working === `instructor-${instructor.id}` ? t('saving') : t('reject')}</button><button className="button button-approve" type="button" disabled={Boolean(working)} onClick={() => void reviewInstructor(instructor, true)}>{t('approveInstructor')}</button></div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
