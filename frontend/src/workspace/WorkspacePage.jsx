import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import Pagination from '../components/Pagination'
import InstructorAgenda from '../instructor/components/InstructorAgenda'
import InstructorPageLayout from '../instructor/components/InstructorPageLayout'
import { fetchInstructorApplication, fetchInstructorDashboard, fetchInstructorStudents } from '../instructor/instructorSlice'
import './workspace.css'

function formatDate(value, locale) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
}

export default function WorkspacePage({ page }) {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const locale = i18n.resolvedLanguage === 'ar' ? 'ar' : 'en'
  const { account, application, applicationLoading, applicationError, students, studentPagination, studentsLoading, loading: dashboardLoading, error: dashboardError } = useSelector((state) => state.instructorDashboard)
  const [studentPage, setStudentPage] = useState(1)

  useEffect(() => {
    if (page === 'pending') {
      const request = dispatch(fetchInstructorApplication())
      request.unwrap().then((session) => {
        if (session.role !== 'instructor') window.location.replace('/instructor/login')
        else if (session.approval_status === 'approved' && session.status === 'active') window.location.replace('/instructor')
      }).catch(() => {})
      return () => request.abort()
    }

    void dispatch(fetchInstructorDashboard())
    if (page === 'students') void dispatch(fetchInstructorStudents(studentPage))
  }, [dispatch, page, studentPage])

  if (page === 'pending') {
    const pendingLoading = applicationLoading || (!application && !applicationError)
    return <InstructorPageLayout account={application} page={t('pendingInstructorTitle')} title={t('pendingInstructorTitle')} description={t('pendingInstructorMessage')}>
      {pendingLoading ? <div className="loading-panel" role="status">{t('loadingProfile')}</div>
        : applicationError ? <p className="error-panel" role="alert">{applicationError}</p>
          : <section className="course-management instructor-content-panel"><h2>{t('applicationStatus')}</h2><p>{t(`status_${application?.approval_status || 'pending'}`, { defaultValue: application?.approval_status || t('status_pending') })}</p></section>}
    </InstructorPageLayout>
  }

  const pageTitle = page === 'students' ? t('studentProgressTitle') : t('agendaTitle')
  const pageDescription = page === 'students' ? t('studentProgressSubtitle') : t('agendaSubtitle')

  return <InstructorPageLayout account={account} page={t(page)} title={pageTitle} description={pageDescription}>
    {dashboardError && <p className="error-panel" role="alert">{dashboardError}</p>}
    {page === 'students' && <section className="course-management instructor-content-panel">
      <div className="section-heading"><div><h2>{t('studentEnrollments')}</h2><p>{t('studentProgressSubtitle')}</p></div><span className="section-count">{studentPagination.total} {t('students')}</span></div>
      {studentsLoading || dashboardLoading ? <div className="loading-panel" role="status">{t('loadingStudents')}</div> : students.length === 0 ? <div className="empty-panel">{t('noStudentEnrollments')}</div> : <div className="table-wrap instructor-student-table-wrap">
        <table className="dashboard-table instructor-student-table">
          <thead><tr><th scope="col">{t('student')}</th><th scope="col">{t('course')}</th><th scope="col">{t('enrolledDate')}</th><th scope="col">{t('enrollmentStatus')}</th></tr></thead>
          <tbody>{students.map((enrollment) => <tr key={enrollment.id}>
            <td>{enrollment.user?.name || '—'}</td>
            <td>{enrollment.course?.title || '—'}</td>
            <td>{formatDate(enrollment.enrolled_at, locale)}</td>
            <td><span className={`status-pill status-${enrollment.status}`}>{t(`status_${enrollment.status}`, { defaultValue: enrollment.status })}</span></td>
          </tr>)}</tbody>
        </table>
      </div>}
      <Pagination currentPage={studentPagination.current_page} lastPage={studentPagination.last_page} total={studentPagination.total} onPageChange={setStudentPage} />
    </section>}
    {page === 'agenda' && <InstructorAgenda />}
  </InstructorPageLayout>
}
