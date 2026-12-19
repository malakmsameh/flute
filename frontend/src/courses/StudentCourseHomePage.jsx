import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import HomeDiscovery from './HomeDiscovery'
import { renderStudentCourseLayout, useStudentLayoutData } from './StudentCourseLayout'

export default function StudentCourseHomePage() {
  const { t } = useTranslation()
  const layoutData = useStudentLayoutData()
  const { account, accountType, isAuthenticated } = useSelector((state) => state.auth)

  useEffect(() => {
    if (!isAuthenticated || accountType !== 'student') window.location.replace('/student/login')
  }, [accountType, isAuthenticated])

  if (!isAuthenticated || accountType !== 'student') return <main className="student-content" role="status">{t('student.loading')}</main>

  return renderStudentCourseLayout(<>
    <header className="student-home-heading">
      <p className="eyebrow">{t('studentWorkspace')}</p>
      <h1>{t('studentHomeTitle', { name: account?.name || '' })}</h1>
      <p>{t('studentHomeDescription')}</p>
      <div className="student-home-actions">
      <a className="secondary-link" href="/student/courses">{t('myCourses')}</a>
      <a className="primary-link" href="/courses">{t('exploreCourses')} ↗</a>
      </div>
    </header>
    <HomeDiscovery />
  </>, layoutData)
}
