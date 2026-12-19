import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import AuthNavigation from './AuthNavigation'
import PasswordEyeIcon from './PasswordEyeIcon'
import './auth-pages.css'

export default function LoginForm() {
  const path = window.location.pathname
  const role = path.startsWith('/admin') ? 'admin' : path.startsWith('/instructor') ? 'instructor' : 'student'
  const { t, i18n } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const isAdmin = role === 'admin'
  const isStudent = role === 'student'
  const dashboardUrl = role === 'student' ? '/student/home' : '/' + role
  let titleKey = 'instructorLoginTitle'
  let labelKey = 'instructorLoginLabel'
  let descriptionKey = 'instructorLoginDescription'
  if (isStudent) {
    titleKey = 'student.loginTitle'
    labelKey = 'student.loginLabel'
    descriptionKey = 'student.loginDescription'
  } else if (isAdmin) {
    titleKey = 'adminLoginTitle'
    labelKey = 'adminLoginLabel'
    descriptionKey = 'adminLoginDescription'
  }

  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await apiRequest('/api/preferences/locale')
      const session = apiData(await apiRequest(`/api/v1/auth/${role}/login`, { method: 'POST', body: { email, password } }))
      if (session.role !== role) throw new Error(t('loginRoleMismatch'))
      window.location.assign(dashboardUrl)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="wattar-auth-page wattar-login-page">
      <AuthNavigation />
      <main className="login-shell">
      <section className="login-art-panel">
        <a className="login-brand" href="/">♫ <span>{t('brand')}</span></a>
        <div className="login-art-copy"><span className="login-art-note">♫</span><p>{t('loginArtEyebrow')}</p><h1>{t(titleKey)}</h1><span className="login-art-line" /></div>
        <p className="login-art-footer">{t('loginArtFooter')}</p>
      </section>
      <section className="login-form-panel">
        <a className="login-back-link" href="/">← {t('backToHome')}</a>
        <div className="login-form-wrap">
          <p className="eyebrow">{t(labelKey)}</p>
          <h2>{t('welcomeBack')}</h2>
          <p className="login-description">{t(descriptionKey)}</p>
          <form className="login-form" onSubmit={submit}>
            {error && <p className="form-error" role="alert">{error}</p>}
            <label className="field"><span>{t('email')}</span><input autoComplete="username" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label className="field"><span>{t('password')}</span><span className="password-input-wrap"><input autoComplete="current-password" required type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} /><button className="password-visibility-toggle" type="button" aria-label={showPassword ? t('hidePassword') : t('showPassword')} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}><PasswordEyeIcon /></button></span></label>
            <button className="button button-primary login-submit" disabled={loading}>{loading ? t('signingIn') : t('signIn')}</button>
          </form>
          {role === 'instructor' && (
            <a className="login-role-switch" href="/register/instructor">
              {i18n.resolvedLanguage === 'ar' ? 'التقديم كمدرّس' : 'Apply as instructor'}
            </a>
          )}
          <a className="login-role-switch" href={isStudent || isAdmin ? '/instructor/login' : '/admin/login'}>{t(isStudent || isAdmin ? 'instructorLoginLink' : 'adminLoginLink')}</a>

          {!isStudent && <a className="login-role-switch" href="/student/login">{t('student.signIn')}</a>}
        </div>
      </section>
      </main>
    </div>
  )
}
