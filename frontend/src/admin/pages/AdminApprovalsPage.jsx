import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AdminLayout from '../components/AdminLayout'
import { fetchAdminApprovals, reviewAdminCourse, reviewAdminInstructor } from '../adminSlice'

export default function AdminApprovalsPage() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const { courses, instructors, loading, error } = useSelector((state) => state.admin.approvals)
  const [working, setWorking] = useState('')
  const [notice, setNotice] = useState('')
  const [reasons, setReasons] = useState({})

  useEffect(() => {
    void dispatch(fetchAdminApprovals())
  }, [dispatch])

  async function reviewCourse(course, decision) {
    setWorking(`course-${course.id}`)
    setNotice('')
    try {
      await dispatch(reviewAdminCourse({
        course,
        decision,
        feedback: t('courseRejectionDefault'),
      })).unwrap()
      setNotice(t(decision === 'approve' ? 'courseApprovedNotice' : 'courseRejectedNotice', { name: course.title }))
    } catch (requestError) {
      setNotice(requestError)
    } finally {
      setWorking('')
    }
  }

  async function reviewInstructor(instructor, approval_status) {
    setWorking(`instructor-${instructor.id}`)
    setNotice('')
    try {
      await dispatch(reviewAdminInstructor({
        instructor,
        approval_status,
        rejection_reason: approval_status === 'rejected' ? reasons[instructor.id]?.trim() || t('rejectedByAdmin') : '',
      })).unwrap()
      setNotice(t(approval_status === 'approved' ? 'instructorApprovedNotice' : 'instructorRejectedNotice', { name: instructor.name }))
    } catch (requestError) {
      setNotice(requestError)
    } finally {
      setWorking('')
    }
  }

  return (
    <AdminLayout title="instructorApplications">
      <section className="welcome-row">
        <div><p className="eyebrow">{t('reviewWorkspace')}</p><h1>{t('instructorApplications')}</h1><p className="page-subtitle">{t('adminSubtitle')}</p></div>
        <button className="button button-outline" type="button" onClick={() => void dispatch(fetchAdminApprovals())} disabled={loading}>{t('refreshQueue')}</button>
      </section>
      {notice && <p className="notice-banner" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label={t('dismiss')}>×</button></p>}
      {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" type="button" onClick={() => void dispatch(fetchAdminApprovals())}>{t('tryAgain')}</button></div>}
      {loading && <div className="loading-panel" role="status">{t('loadingReviewQueue')}</div>}

      {!loading && !error && <section className="metric-grid admin-metric-grid" aria-label={t('reviewQueueSummary')}>
        <a className="metric-card metric-card-link" href="#course-reviews"><span className="metric-icon">♫</span><div><span className="metric-label">{t('pendingCourses')}</span><strong>{courses.length}</strong><small>{t('awaitingCourseReview')}</small></div></a>
        <a className="metric-card metric-card-link" href="#instructor-reviews"><span className="metric-icon metric-icon-sand">♬</span><div><span className="metric-label">{t('pendingInstructors')}</span><strong>{instructors.length}</strong><small>{t('awaitingInstructorReview')}</small></div></a>
      </section>}

      <section className="section-block review-section" id="course-reviews">
        <div className="section-heading"><div><p className="eyebrow">{t('courseQuality')}</p><h2>{t('pendingCourses')}</h2></div><span className="section-count">{courses.length} {t('toReview')}</span></div>
        {!loading && !error && courses.length === 0 && <div className="empty-panel compact-empty"><span className="empty-icon">✓</span><h3>{t('allCoursesReviewed')}</h3><p>{t('noPendingCourses')}</p></div>}
        {courses.length > 0 && <div className="review-list">{courses.map((course) => (
          <article className="review-card" key={course.id}>
            <div className="review-art">{course.thumbnail ? <img src={course.thumbnail} alt="" /> : <span aria-hidden="true">♫</span>}</div>
            <div className="review-details">
              <div className="review-title-row"><div><span className="review-kicker">{course.category?.name || t('musicCourse')}</span><h3>{course.title}</h3></div><span className="status-pill status-pending">{t('status_pending_review')}</span></div>
              <p className="review-description">{course.description}</p>
              <div className="review-meta"><span>{t('byInstructor')} <strong>{course.instructor?.name || t('unknownInstructor')}</strong></span><span>{t(`level_${course.level}`, { defaultValue: course.level })}</span><span>{Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}</span></div>
            </div>
            <div className="review-actions"><button className="button button-approve" type="button" disabled={Boolean(working)} onClick={() => void reviewCourse(course, 'approve')}>{working === `course-${course.id}` ? t('saving') : t('approve')}</button><button className="button button-reject" type="button" disabled={Boolean(working)} onClick={() => void reviewCourse(course, 'reject')}>{t('reject')}</button></div>
          </article>
        ))}</div>}
      </section>

      <section className="section-block review-section" id="instructor-reviews">
        <div className="section-heading"><div><p className="eyebrow">{t('instructorOnboarding')}</p><h2>{t('instructorApplications')}</h2></div><span className="section-count">{instructors.length} {t('toReview')}</span></div>
        {!loading && !error && instructors.length === 0 && <div className="empty-panel compact-empty"><span className="empty-icon">✓</span><h3>{t('allInstructorsReviewed')}</h3><p>{t('noPendingInstructors')}</p></div>}
        {instructors.length > 0 && <div className="instructor-review-grid">{instructors.map((instructor) => (
          <article className="instructor-review-card" key={instructor.id}>
            <div className="instructor-profile"><span className="avatar instructor-avatar">{instructor.profile_image ? <img src={instructor.profile_image} alt="" /> : instructor.name?.slice(0, 1)}</span><div><h3>{instructor.name}</h3><span>{instructor.email}</span></div><span className="status-pill status-pending">{t('status_pending')}</span></div>
            <p className="instructor-bio">{instructor.bio || t('noInstructorBio')}</p>
            <div className="instructor-facts"><span><strong>{instructor.experience_years || 0}</strong> {t('yearsExperience')}</span><span><strong>{instructor.courses_count || 0}</strong> {t('courses')}</span></div>
            {instructor.qualifications && <p className="qualifications"><span>{t('qualifications')}: </span>{instructor.qualifications}</p>}
            <label className="field rejection-field"><span>{t('rejectionReasonOptional')}</span><textarea rows="2" value={reasons[instructor.id] || ''} onChange={(event) => setReasons((current) => ({ ...current, [instructor.id]: event.target.value }))} /></label>
            <div className="instructor-actions"><button className="button button-reject" type="button" disabled={Boolean(working)} onClick={() => void reviewInstructor(instructor, 'rejected')}>{working === `instructor-${instructor.id}` ? t('saving') : t('reject')}</button><button className="button button-approve" type="button" disabled={Boolean(working)} onClick={() => void reviewInstructor(instructor, 'approved')}>{t('approveInstructor')}</button></div>
          </article>
        ))}</div>}
      </section>
    </AdminLayout>
  )
}
