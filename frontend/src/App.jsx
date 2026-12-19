import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import InstructorDashboard from './instructor/pages/InstructorDashboard'
import AdminDashboard from './admin/pages/AdminDashboard'
import InstructorLoginPage from './instructor/pages/InstructorLoginPage'
import AdminLoginPage from './admin/pages/AdminLoginPage'
import AdminResourcePage from './admin/pages/AdminResourcePage'
import AdminApprovalsPage from './admin/pages/AdminApprovalsPage'
import WorkspacePage from './workspace/WorkspacePage'
import VerifyCertificatePage from './certificates/pages/VerifyCertificatePage'
import StudentApp from './student/StudentApp'
import CourseCatalogPage from './courses/CourseCatalogPage'
import CourseDetailsPage from './courses/CourseDetailsPage'
import PublicLandingPage from './courses/PublicLandingPage'
import StudentCourseHomePage from './courses/StudentCourseHomePage'
import RegisterPage from './auth/RegisterPage'
import InstructorRegisterPage from './auth/InstructorRegisterPage'
import StudentLoginPage from './auth/StudentLoginPage'
import StudentOnboardingPage from './auth/StudentOnboardingPage'
import { readLocale } from './i18n'
import InstructorSettingsPage from './instructor/pages/InstructorSettingsPage'
import './App.css'
import './dashboard.css'

function App() {
  const { i18n: activeI18n } = useTranslation()
  const locale = activeI18n.resolvedLanguage || readLocale()
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/certificates/verify') return <VerifyCertificatePage />
  if (path === '/student/home') return <StudentCourseHomePage />
  if (path === '/student/login' || path === '/login') return <StudentLoginPage />
  if (path === '/student' || path.startsWith('/student/')) return <StudentApp path={path} />
  const courseDetailsMatch = path.match(/^\/courses\/(\d+)$/)
  //dana register : Show the student registration page.
  if (path === '/register') return <RegisterPage />
  // Show the instructor registration page.
if (path === '/register/instructor') return <InstructorRegisterPage />
// Show the student onboarding page.
if (path === '/onboarding') return <StudentOnboardingPage />

  if (courseDetailsMatch) return <CourseDetailsPage courseId={courseDetailsMatch[1]} />
  if (path === '/courses' || path === '/explore') return <CourseCatalogPage />
  if (path === '/instructor/login') return <InstructorLoginPage />
  if (path === '/admin/login') return <AdminLoginPage />
  if (path === '/instructor/courses') return <InstructorDashboard mode="courses" />
  if (path === '/instructor/lessons') return <InstructorDashboard mode="lessons" />
  if (path === '/instructor/quizzes') return <InstructorDashboard mode="quizzes" />
  if (path === '/instructor/settings') return <InstructorSettingsPage />
  if (path === '/instructor/analytics') return <InstructorDashboard mode="analytics" />
  if (path === '/instructor') return <InstructorDashboard mode="overview" />
  if (path === '/instructor/students' || path === '/instructor/agenda' || path === '/instructor/pending') {
    return <WorkspacePage page={path.split('/')[2]} />
  }
  if (path === '/admin/approvals') return <AdminApprovalsPage />
  if (path === '/admin') return <AdminDashboard />
  if (path.startsWith('/admin/')) {
    const resource = path.split('/')[2]
    const adminResource = resource === 'users' ? 'students' : resource
    if (['courses', 'instructors', 'students', 'categories', 'payments', 'rewards', 'reports'].includes(adminResource)) {
      return <AdminResourcePage resource={adminResource} />
    }
    return <AdminDashboard />
  }
  return <PublicLandingPage />
}

export default App
