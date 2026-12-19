import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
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
import PublicLandingPage from './courses/PublicLandingPage'
import StudentProfilePage from './auth/StudentProfilePage'
import RegisterPage from './auth/RegisterPage'
import InstructorRegisterPage from './auth/InstructorRegisterPage'
import AccountLoginPage from './auth/StudentLoginPage'
import StudentOnboardingPage from './auth/StudentOnboardingPage'
import InstructorSettingsPage from './instructor/pages/InstructorSettingsPage'
import './App.css'
import './dashboard.css'

function App() {
  const { i18n } = useTranslation()
  const locale = i18n.resolvedLanguage || 'ar'

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/certificates/verify') return <VerifyCertificatePage />
  if (path === '/student/home') return <StudentCourseHomePage />
  if (path === '/profile') return <StudentProfilePage />
  if (path === '/student/login') return <AccountLoginPage />
  if (path === '/student' || path.startsWith('/student/')) return <StudentApp />

  const courseDetailsMatch = path.match(/^\/courses\/(\d+)$/)
  if (path === '/register') return <RegisterPage />
  if (path === '/register/instructor') return <InstructorRegisterPage />
  if (path === '/login') return <AccountLoginPage />
  if (path === '/onboarding') return <StudentOnboardingPage />
  if (courseDetailsMatch) return <CourseDetailsPage />
  if (path === '/courses' || path === '/explore') return <CourseCatalogPage />
  if (path === '/instructor/login') return <AccountLoginPage />
  if (path === '/admin/login') return <AdminLoginPage />
  if (path === '/instructor/courses') return <InstructorDashboard />
  if (path === '/instructor/lessons') return <InstructorDashboard />
  if (path === '/instructor/quizzes') return <InstructorDashboard />
  if (path === '/instructor/settings') return <InstructorSettingsPage />
  if (path === '/instructor/analytics') return <InstructorDashboard />
  if (path === '/instructor') return <InstructorDashboard />
  if (path === '/instructor/students' || path === '/instructor/agenda' || path === '/instructor/pending') {
    return <WorkspacePage />
  }
  if (path === '/admin/approvals' || path === '/admin/instructors') return <AdminApprovalsPage />
  if (path === '/admin') return <AdminDashboard />
  if (path.startsWith('/admin/')) {
    return <AdminResourcePage />
  }

  return <PublicLandingPage />
}

export default App
