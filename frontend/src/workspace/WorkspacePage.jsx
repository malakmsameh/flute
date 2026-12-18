import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import SignOutButton from '../auth/SignOutButton'
import Pagination from '../components/Pagination'
import InstructorAgenda from '../instructor/components/InstructorAgenda'
import InstructorHeaderTools from '../instructor/components/InstructorHeaderTools'
import InstructorSidebar from '../instructor/components/InstructorSidebar'
import { InstructorSettingsBar, InstructorThemeToggle } from '../instructor/components/InstructorSettingsBar'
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
        if (session.role !== 'instructor') {
          window.location.replace('/instructor/login')
        } else if (session.approval_status === 'approved' && session.status === 'active') {
          window.location.replace('/instructor')
        }
      }).catch(() => {})
      return () => request.abort()
    }

    void dispatch(fetchInstructorDashboard())
    if (page === 'students') void dispatch(fetchInstructorStudents(studentPage))
  }, [dispatch, page, studentPage])

  const pageTitle = page === 'students' ? t('studentProgressTitle') : t('agendaTitle')
  const pageDescription = page === 'students' ? t('studentProgressSubtitle') : t('agendaSubtitle')
  const error = dashboardError
  const pendingLoading = applicationLoading || (!application && !applicationError)

  if (page === 'pending') {
    return <div className="workspace-shell dashboard-app instructor-course-shell instructor-layout">
      <InstructorSidebar account={application} />
      <main className="workspace-main dashboard-main">
        <InstructorSettingsBar />
        <header className="workspace-topbar dashboard-topbar">
          <div className="breadcrumb"><span>{t('workspace')}</span><span aria-hidden="true">/</span><strong>{t('pendingInstructorTitle')}</strong></div>
          <div className="topbar-actions"><InstructorHeaderTools controlsOnly /><InstructorThemeToggle /><SignOutButton role="instructor" /></div>
        </header>
        <div className="workspace-content dashboard-content">
          <section className="welcome-row"><div><p className="eyebrow">{t('instructorWorkspace')}</p><h1>{t('pendingInstructorTitle')}</h1><p className="page-subtitle">{t('pendingInstructorMessage')}</p></div></section>
          {pendingLoading ? <div className="loading-panel" role="status">{t('loadingProfile')}</div>
            : applicationError ? <p className="error-panel" role="alert">{applicationError}</p>
              : <section className="course-management"><h2>{t('applicationStatus')}</h2><p>{t(`status_${application?.approval_status || 'pending'}`, { defaultValue: application?.approval_status || t('status_pending') })}</p></section>}
        </div>
      </main>
    </div>
  }

  return <div className="workspace-shell dashboard-app instructor-course-shell instructor-layout">
    <InstructorSidebar account={account} />
    <main className="workspace-main dashboard-main">
      <InstructorSettingsBar />
      <header className="workspace-topbar dashboard-topbar">
        <div className="breadcrumb"><span>{t('workspace')}</span><span aria-hidden="true">/</span><strong>{t(page)}</strong></div>
        <div className="topbar-actions">
          <a className="button button-primary schedule-meeting-shortcut" href="/instructor/agenda">{t('createOnlineMeeting')}</a>
          <a className="role-switch" href="/admin">{t('adminDashboard')} <span aria-hidden="true">↗</span></a>
          <InstructorHeaderTools controlsOnly />
          <InstructorThemeToggle />
          <SignOutButton role="instructor" />
        </div>
      </header>

      <div className="workspace-content dashboard-content">
        <section className="welcome-row">
          <div><p className="eyebrow">{t('instructorWorkspace')}</p><h1>{pageTitle}</h1><p className="page-subtitle">{pageDescription}</p></div>
        </section>
        {error && <p className="error-panel" role="alert">{error}</p>}
        {page === 'students' && <section className="course-management">
          <div className="section-heading"><div><h2>{t('studentEnrollments')}</h2><p>{t('studentProgressSubtitle')}</p></div></div>
          {studentsLoading || dashboardLoading ? <div className="loading-panel" role="status">{t('loadingStudents')}</div> : students.length === 0 ? <div className="empty-panel">{t('noStudentEnrollments')}</div> : <div className="workspace-scroll">
            <table><thead><tr><th>{t('student')}</th><th>{t('course')}</th><th>{t('enrolledDate')}</th><th>{t('enrollmentStatus')}</th></tr></thead>
              <tbody>{students.map((enrollment) => <tr key={enrollment.id}>
                <td>{enrollment.user?.name || '—'}</td>
                <td>{enrollment.course?.title || '—'}</td>
                <td>{formatDate(enrollment.enrolled_at, locale)}</td>
                <td><span className="workspace-chip">{t(`status_${enrollment.status}`, { defaultValue: enrollment.status })}</span></td>
              </tr>)}</tbody>
            </table>
          </div>}
          <Pagination currentPage={studentPagination.current_page} lastPage={studentPagination.last_page} total={studentPagination.total} onPageChange={setStudentPage} />
        </section>}
        {page === 'agenda' && <InstructorAgenda />}
      </div>
    </main>
  </div>
}
