import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import appI18n, { isLocale, readLocale, saveLocale } from '../i18n'
import SignOutButton from '../auth/SignOutButton'
import LoginForm from '../auth/LoginForm'
import QuizLibrary from './pages/QuizLibrary'
import QuizDetails from './pages/QuizDetails'
import QuizAttempt from './pages/QuizAttempt'
import QuizResults from './pages/QuizResults'
import AttemptHistory from './components/AttemptHistory'
import PaymentsPage from '../payments/PaymentsPage'
import MyCertificatesPage from '../certificates/pages/MyCertificatesPage'
import './student.css'

export function StudentLanguageButton() {
  const { t, i18n } = useTranslation()
  const [error, setError] = useState('')
  async function switchLanguage() {
    const locale = readLocale() === 'ar' ? 'en' : 'ar'
    try {
      await apiRequest('/api/preferences/locale')
      await apiRequest('/api/preferences/locale', { method: 'PUT', body: { locale } })
      saveLocale(locale)
      await i18n.changeLanguage(locale)
      setError('')
    } catch {
      setError(t('syncError'))
    }
  }
  return <div className="student-language">
    <button type="button" className="language-switch" onClick={switchLanguage}>{readLocale() === 'ar' ? t('english') : t('arabic')}</button>
    {error && <small role="status">{error}</small>}
  </div>
}

export function StudentLogin() {
  return <div className="student-login">
    <div className="student-login-language"><StudentLanguageButton /></div>
    <LoginForm role="student" />
  </div>
}

export default function StudentApp({ path }) {
  const { t } = useTranslation()
  const [account, setAccount] = useState(null)
  const [error, setError] = useState('')

  // Restore the Laravel session before mounting a student page.
  useEffect(() => {
    let active = true
    async function checkSession() {
      try {
        const session = apiData(await apiRequest('/api/v1/session'))
        if (!active) return
        if (session.role !== 'student') {
          window.location.replace('/student/login')
          return
        }
        // Restore account language so React and localized Laravel content agree.
        try {
          const preference = await apiRequest('/api/preferences/locale')
          if (active && isLocale(preference.locale)) {
            saveLocale(preference.locale)
            await appI18n.changeLanguage(preference.locale)
          }
        } catch {
          // A locale request failure does not invalidate the session.
        }
        if (active) setAccount(session)
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    void checkSession()
    return () => { active = false }
  }, [])

  if (error) return <main className="student-content"><section className="student-card">
    <h1>{t('student.signInRequired')}</h1><p role="alert">{error}</p>
    <div className="student-actions"><a className="student-button primary" href="/student/login">{t('signIn')}</a><button className="student-button" onClick={() => window.location.reload()}>{t('tryAgain')}</button></div>
  </section></main>
  if (!account) return <main className="student-content" role="status">{t('student.loading')}</main>

  const parts = path.split('/')
  const section = parts[2]
  const id = parts[3]
  let page = <QuizLibrary section={section} id={id} />
  if (section === 'quizzes' && id) page = <QuizDetails quizId={id} />
  if (section === 'attempts' && id) page = <QuizAttempt attemptId={id} />
  if (section === 'results' && id) page = <QuizResults attemptId={id} />
  if (section === 'history') page = <AttemptHistory />
  if (section === 'payments') page = <PaymentsPage paymentId={id} />
  if (section === 'certificates') page = <MyCertificatesPage studentId={account.id} />

  return <div className="student-shell">
    <header className="student-header">
      <a className="student-brand" href="/student/quizzes"><span aria-hidden="true">♫</span>{t('brand')}</a>
      <nav aria-label={t('mainNavigation')}>
        <a href="/student/quizzes">{t('student.available')}</a>
        <a href="/student/history">{t('student.history')}</a>
        <a href="/student/payments">{t('pay.history')}</a>
        <a href="/student/certificates" aria-current={section === 'certificates' ? 'page' : undefined}>{t('cert.mine')}</a>
      </nav>
      <div className="student-account"><span>{account.name}</span><StudentLanguageButton /><SignOutButton role="student" /></div>
    </header>
    <main className="student-content">{page}</main>
  </div>
}
