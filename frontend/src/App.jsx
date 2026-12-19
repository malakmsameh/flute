import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from './i18n'
import InstructorDashboard from './instructor/pages/InstructorDashboard'
import AdminDashboard from './admin/pages/AdminDashboard'
import AdminLoginPage from './admin/pages/AdminLoginPage'
import AdminResourcePage from './admin/pages/AdminResourcePage'
import AdminApprovalsPage from './admin/pages/AdminApprovalsPage'
import WorkspacePage from './workspace/WorkspacePage'
import VerifyCertificatePage from './certificates/pages/VerifyCertificatePage'
import StudentApp from './student/StudentApp'
import StudentCourseHomePage from './courses/StudentCourseHomePage'
import CourseCatalogPage from './courses/CourseCatalogPage'
import CourseDetailsPage from './courses/CourseDetailsPage'
import StudentProfilePage from './auth/StudentProfilePage'
import RegisterPage from './auth/RegisterPage'
import InstructorRegisterPage from './auth/InstructorRegisterPage'
import AccountLoginPage from './auth/StudentLoginPage'
import StudentOnboardingPage from './auth/StudentOnboardingPage'
import InstructorSettingsPage from './instructor/pages/InstructorSettingsPage'
import PasswordRecoveryPage from './auth/PasswordRecoveryPage'
import PublicLandingPage from './courses/PublicLandingPage'
import './App.css'
import './dashboard.css'

function App() {
  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
    if (i18n.resolvedLanguage !== 'ar') void i18n.changeLanguage('ar')
  }, [])

  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const guard = (role, page) => <AccountGate role={role}>{page}</AccountGate>

  if (path === '/certificates/verify') return <VerifyCertificatePage />
  if (path === '/student/home') return guard('student', <StudentCourseHomePage />)
  if (path === '/profile') return guard('student', <StudentProfilePage />)
  if (path === '/student/login') return <AccountLoginPage workspace />
  if (path === '/student' || path.startsWith('/student/')) return <StudentApp path={path} />
  if (path === '/register') return <RegisterPage />
  if (path === '/forgot-password') return <PasswordRecoveryPage />
  if (path === '/reset-password') return <PasswordRecoveryPage reset />
  if (path === '/register/instructor') return <InstructorRegisterPage />
  if (path === '/login') return <AccountLoginPage />
  if (path === '/onboarding') return guard('student', <StudentOnboardingPage />)

  const courseMatch = path.match(/^\/courses\/(\d+)$/)
  if (courseMatch) return <CourseDetailsPage courseId={courseMatch[1]} />
  if (path === '/courses' || path === '/explore') return <CourseCatalogPage />
  if (path === '/instructor/login') return <AccountLoginPage role="instructor" />
  if (path === '/admin/login') return <AdminLoginPage />
  if (path === '/instructor/courses') return guard('instructor', <InstructorDashboard mode="courses" />)
  if (path === '/instructor/lessons') return guard('instructor', <InstructorDashboard mode="lessons" />)
  if (path === '/instructor/quizzes') return guard('instructor', <InstructorDashboard mode="quizzes" />)
  if (path === '/instructor/settings') return guard('instructor', <InstructorSettingsPage />)
  if (path === '/instructor/analytics') return guard('instructor', <InstructorDashboard mode="analytics" />)
  if (path === '/instructor') return guard('instructor', <InstructorDashboard mode="overview" />)
  if (['/instructor/students', '/instructor/agenda', '/instructor/pending'].includes(path)) {
    return guard('instructor', <WorkspacePage page={path.split('/')[2]} />)
  }
  if (path === '/admin/approvals') return guard('admin', <AdminApprovalsPage />)
  if (path === '/admin') return guard('admin', <AdminDashboard />)
  if (path.startsWith('/admin/')) {
    const resource = path.split('/')[2]
    return guard('admin', <AdminResourcePage resource={resource === 'users' ? 'students' : resource} />)
  }
  return <PublicLandingPage />
}

function AccountGate({ role, children }) {
  const { t } = useTranslation()
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    let active = true
    fetch('/api/v1/session', { credentials: 'include', headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) throw new Error('unauthorized')
        const result = await response.json()
        const account = result.data || result
        if (account.role !== role) throw new Error('unauthorized')
        if (active) setAllowed(true)
      })
      .catch(() => {
        if (active) {
          const login = role === 'admin' ? '/admin/login' : role === 'instructor' ? '/instructor/login' : '/student/login'
          window.location.replace(login)
        }
      })
    return () => { active = false }
  }, [role])

  if (!allowed) return <main className="workspace-loading" role="status">{t('loadingDashboard')}</main>
  return children
}

export default App
