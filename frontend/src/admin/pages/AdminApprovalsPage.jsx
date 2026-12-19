import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { renderPagination } from '../../components/Pagination'
import { renderAdminLayout, useAdminLayoutData } from '../components/AdminLayout'
import { renderInstructorApprovalCard } from '../components/InstructorApprovalCard'
import { fetchAdminApprovals, reviewAdminCourse, reviewAdminInstructor } from '../adminSlice'
import './admin-approvals.css'

export default function AdminApprovalsPage() {
  const { t } = useTranslation()
  const layout = useAdminLayoutData()
  const dispatch = useDispatch()
  const { courses, instructors, coursePagination, instructorPagination, loading, error } = useSelector((state) => state.admin.approvals)
  const [coursePage, setCoursePage] = useState(1)
  const [instructorPage, setInstructorPage] = useState(1)
  const [working, setWorking] = useState('')
  const [notice, setNotice] = useState('')
  const [reasons, setReasons] = useState({})
  const [certificateOpened, setCertificateOpened] = useState({})
  const [certificateReviewed, setCertificateReviewed] = useState({})

  useEffect(() => {
    void dispatch(fetchAdminApprovals({ coursePage, instructorPage }))
  }, [coursePage, dispatch, instructorPage])

  function refreshQueue() {
    void dispatch(fetchAdminApprovals({ coursePage, instructorPage }))
  }

  async function reviewCourse(course, decision) {
    setWorking(`course-${course.id}`)
    setNotice('')
    try {
      await dispatch(reviewAdminCourse({ course, decision, feedback: t('courseRejectionDefault') })).unwrap()
      setNotice(t(decision === 'approve' ? 'courseApprovedNotice' : 'courseRejectedNotice', { name: course.title }))
      if (courses.length === 1 && coursePage > 1) setCoursePage(coursePage - 1)
      else void dispatch(fetchAdminApprovals({ coursePage, instructorPage }))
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
      if (instructors.length === 1 && instructorPage > 1) setInstructorPage(instructorPage - 1)
      else void dispatch(fetchAdminApprovals({ coursePage, instructorPage }))
    } catch (requestError) {
      setNotice(requestError)
    } finally {
      setWorking('')
    }
  }

  return renderAdminLayout(<>
    <section className="welcome-row">
      <div><p className="eyebrow">{t('reviewWorkspace')}</p><h1>{t('instructorApplications')}</h1><p className="page-subtitle">{t('adminSubtitle')}</p></div>
      <button className="button button-outline" type="button" onClick={refreshQueue} disabled={loading}>{t('refreshQueue')}</button>
    </section>
    {notice && <p className="notice-banner" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label={t('dismiss')}>×</button></p>}
    {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" type="button" onClick={refreshQueue}>{t('tryAgain')}</button></div>}
    {loading && <div className="loading-panel" role="status">{t('loadingReviewQueue')}</div>}

    {!loading && !error && <section className="metric-grid admin-metric-grid" aria-label={t('reviewQueueSummary')}>
      <a className="metric-card metric-card-link" href="#course-reviews"><span className="metric-icon" aria-hidden="true">♫</span><div><span className="metric-label">{t('pendingCourses')}</span><strong>{coursePagination.total}</strong><small>{t('awaitingCourseReview')}</small></div></a>
      <a className="metric-card metric-card-link" href="#instructor-reviews"><span className="metric-icon metric-icon-sand" aria-hidden="true">♫</span><div><span className="metric-label">{t('pendingInstructors')}</span><strong>{instructorPagination.total}</strong><small>{t('awaitingInstructorReview')}</small></div></a>
    </section>}

    <section className="section-block review-section" id="course-reviews">
      <div className="section-heading"><div><p className="eyebrow">{t('courseQuality')}</p><h2>{t('pendingCourses')}</h2></div><span className="section-count">{coursePagination.total} {t('toReview')}</span></div>
      {!loading && !error && courses.length === 0 && <div className="empty-panel compact-empty"><span className="empty-icon" aria-hidden="true">✓</span><h3>{t('allCoursesReviewed')}</h3><p>{t('noPendingCourses')}</p></div>}
      {courses.length > 0 && <div className="table-wrap admin-table-wrap"><table className="dashboard-table admin-data-table admin-approval-table">
        <thead><tr><th scope="col">{t('course')}</th><th scope="col">{t('byInstructor')}</th><th scope="col">{t('difficulty')}</th><th scope="col">{t('price')}</th><th scope="col">{t('submittedAt')}</th><th scope="col">{t('actions')}</th></tr></thead>
        <tbody>{courses.map((course) => <tr key={course.id}>
          <td className="admin-record-name">{course.title}<small className="admin-cell-note">{course.category?.name || t('musicCourse')}</small></td>
          <td>{course.instructor?.name || t('unknownInstructor')}</td>
          <td>{t(`level_${course.level}`, { defaultValue: course.level })}</td>
          <td>{Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}</td>
          <td>{course.submitted_at ? new Date(course.submitted_at).toLocaleDateString() : '—'}</td>
          <td><div className="admin-resource-actions"><button className="button button-approve" type="button" disabled={Boolean(working)} onClick={() => void reviewCourse(course, 'approve')}>{working === `course-${course.id}` ? t('saving') : t('approve')}</button><button className="button button-reject" type="button" disabled={Boolean(working)} onClick={() => void reviewCourse(course, 'reject')}>{t('reject')}</button></div></td>
        </tr>)}</tbody>
      </table></div>}
      {!error && renderPagination(coursePagination.current_page, coursePagination.last_page, coursePagination.total, setCoursePage, t)}
    </section>

    <section className="section-block review-section" id="instructor-reviews">
      <div className="section-heading"><div><p className="eyebrow">{t('instructorOnboarding')}</p><h2>{t('instructorApplications')}</h2></div><span className="section-count">{instructorPagination.total} {t('toReview')}</span></div>
      {!loading && !error && instructors.length === 0 && <div className="empty-panel compact-empty"><span className="empty-icon" aria-hidden="true">✓</span><h3>{t('allInstructorsReviewed')}</h3><p>{t('noPendingInstructors')}</p></div>}
      {instructors.length > 0 && <div className="admin-instructor-application-list">
        {instructors.map((instructor) => renderInstructorApprovalCard(
          instructor,
          reasons[instructor.id] || '',
          (id, value) => setReasons((current) => ({ ...current, [id]: value })),
          working === `instructor-${instructor.id}`,
          reviewInstructor,
          t,
          certificateOpened[instructor.id],
          certificateReviewed[instructor.id],
          (id) => { setCertificateOpened((current) => ({ ...current, [id]: true })); setCertificateReviewed((current) => ({ ...current, [id]: false })) },
          (id, checked) => setCertificateReviewed((current) => ({ ...current, [id]: checked })),
        ))}
      </div>}
      {!error && renderPagination(instructorPagination.current_page, instructorPagination.last_page, instructorPagination.total, setInstructorPage, t)}
    </section>
  </>, 'instructorApplications', layout, t)
}
