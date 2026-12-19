import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch } from 'react-redux'
import { loginAccount } from './authSlice'
import { fetchStudentPreferences } from './preferencesSlice'
import { renderAuthLayout } from './AuthLayout'
import PasswordEyeIcon from './PasswordEyeIcon'
import { catalogUrlForPreferences } from '../courses/catalogPreferences'

export default function AccountLoginPage() {
  const { t, i18n } = useTranslation()
  const path = window.location.pathname
  const role = path === '/instructor/login' ? 'instructor' : 'student'
  const workspace = path === '/student/login'
  const instructor = role === 'instructor'
  const dispatch = useDispatch()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    const form = new FormData(event.currentTarget)
    const credentials = {
      email: form.get('email'),
      password: form.get('password'),
    }

    setIsSubmitting(true)
    setError('')

    try {
      await dispatch(loginAccount({ role, credentials })).unwrap()

      // Both dashboards use the same Laravel session as this form.
      let nextPath = '/instructor'
      if (!instructor) {
        const preferences = await dispatch(fetchStudentPreferences()).unwrap()
        const selected = new Set(preferences.selected_category_ids.map(String))
        const activeIds = preferences.categories.map(({ id }) => String(id)).filter((id) => selected.has(id))
        const returnToCourses = new URLSearchParams(window.location.search).get('returnTo') === 'courses'
        nextPath = returnToCourses ? catalogUrlForPreferences(preferences.learning_level, activeIds) : workspace ? '/student' : '/'
        if (!preferences.learning_level || !activeIds.length) {
          nextPath = returnToCourses ? '/onboarding?returnTo=courses' : '/onboarding'
        }
      }

      window.location.assign(nextPath)
    } catch (requestError) {
      setError(t(instructor ? 'instructorSignInError' : 'studentSignInError'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return renderAuthLayout(t(instructor ? 'instructorLoginTitle' : 'studentLoginTitle'), <>
      <p className="auth-description">{t(instructor ? 'instructorLoginDescription' : 'studentLoginDescription')}</p>

      <nav className="row auth-roles" aria-label={t('signInAs')}>
        <a href="/login" aria-current={!instructor ? 'page' : undefined} className={instructor ? 'btn' : 'btn primary'}>{t('studentRole')}</a>
        <a href="/instructor/login" aria-current={instructor ? 'page' : undefined} className={instructor ? 'btn primary' : 'btn'}>{t('instructorRole')}</a>
      </nav>

      <form onSubmit={handleSubmit}>
        {error && <p className="auth-alert" role="alert">{error}</p>}

        <label>
          <small>{t('emailAddress')}</small>
          <input
            autoComplete="email"
            name="email"
            required
            type="email"
          />
        </label>

        <label>
          <small>{t('password')}</small>
          <span className="password-input-wrap"><input
            autoComplete="current-password"
            name="password"
            required
            type={showPassword ? 'text' : 'password'}
          /><button className="password-visibility-toggle" type="button" aria-label={showPassword ? t('hidePassword') : t('showPassword')} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}><PasswordEyeIcon /></button></span>
        </label>

        <div style={{ height: 22 }} />

        <button className="btn primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? t('signingIn') : t('signInAction')}
        </button>
      </form>

      <a className="btn" href={instructor ? '/register/instructor' : '/register'}>
        {t('createAccount')}
      </a>
  </>, t, i18n.resolvedLanguage)

}
