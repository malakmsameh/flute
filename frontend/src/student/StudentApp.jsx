import { useDispatch, useSelector } from 'react-redux'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateLocale } from '../ui/uiSlice'
import LoginForm from '../auth/LoginForm'
import { renderStudentCourseLayout, useStudentLayoutData } from '../courses/StudentCourseLayout'
import QuizLibrary from './pages/QuizLibrary'
import QuizDetails from './pages/QuizDetails'
import QuizAttempt from './pages/QuizAttempt'
import QuizResults from './pages/QuizResults'
import StudentMeetings from './pages/StudentMeetings'
import PaymentsPage from '../payments/PaymentsPage'
import MyCertificatesPage from '../certificates/pages/MyCertificatesPage'
import StudentProfilePage from './pages/StudentProfilePage'
import StudentCoursesPage from './pages/StudentCoursesPage'
import './student.css'

export function StudentLanguageButton() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const locale = useSelector((state) => state.ui.locale)
  const [error, setError] = useState('')
  async function switchLanguage() {
    const next = locale === 'ar' ? 'en' : 'ar'
    try {
      const result = await dispatch(updateLocale(next))
      if (updateLocale.rejected.match(result)) throw new Error('Locale could not be saved.')
      setError('')
    } catch {
      setError(t('syncError'))
    }
  }
  return <div className="student-language">
    <button type="button" className="language-switch" onClick={switchLanguage}>{locale === 'ar' ? t('english') : t('arabic')}</button>
    {error && <small role="status">{error}</small>}
  </div>
}

export function StudentLogin() {
  return <div className="student-login">
    <div className="student-login-language"><StudentLanguageButton /></div>
    <LoginForm />
  </div>
}

export default function StudentApp() {
  const layoutData = useStudentLayoutData()
  const { account, accountType, isAuthenticated } = useSelector((state) => state.auth)
  const path = location.pathname.replace(/\/$/, '')
  if (!isAuthenticated || accountType !== 'student') {
    window.location.replace('/student/login')
    return null
  }

  const parts = path.split('/')
  const section = parts[2]
  const id = parts[3]
  let page = <QuizLibrary />
  if (section === 'courses') page = <StudentCoursesPage />
  if (section === 'quizzes' && id) page = <QuizDetails />
  if (section === 'attempts' && id) page = <QuizAttempt />
  if (section === 'results' && id) page = <QuizResults />
  if (section === 'exams') page = <QuizLibrary />
  if (section === 'meetings') page = <StudentMeetings />
  if (section === 'payments') page = <PaymentsPage paymentId={id} />
  if (section === 'certificates') page = <MyCertificatesPage studentId={account?.id} />
  if (section === 'profile') page = <StudentProfilePage />

  return renderStudentCourseLayout(page, layoutData)
}
