import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { persistor } from '../store'
import { loginAccount } from './authSlice'
import { fetchStudentPreferences } from './preferencesSlice'
import AuthLayout from './AuthLayout'
import { useTranslation } from 'react-i18next'

export default function AccountLoginPage({ role = 'student', workspace = false }) {
  const { t } = useTranslation()
  const instructor = role === 'instructor'
  const dispatch = useDispatch()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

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
        const selected = preferences.selected_category_ids.map(String)
        const hasInstrument = preferences.categories.some(({ id }) => selected.includes(String(id)))
        nextPath = workspace ? '/student' : '/'
        if (!preferences.learning_level || !hasInstrument) nextPath = '/onboarding'
      }

      // Save the auth state before the browser loads the next page.
      await persistor.flush()
      window.location.assign(nextPath)
    } catch (requestError) {
      setError(
        typeof requestError === 'string'
          ? requestError
          : requestError?.message || 'Unable to sign in. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout title={t(instructor ? 'instructorLoginTitle' : 'studentLoginTitle')}>
      <p className="auth-description">{t(instructor ? 'instructorLoginDescription' : 'studentLoginDescription')}</p>

      <nav className="row auth-roles" aria-label={t('signInAs')}>
        <a href="/login" aria-current={!instructor ? 'page' : undefined} className={instructor ? 'btn' : 'btn primary'}>{t('accountRole_student')}</a>
        <a href="/instructor/login" aria-current={instructor ? 'page' : undefined} className={instructor ? 'btn primary' : 'btn'}>{t('accountRole_instructor')}</a>
      </nav>

      <form onSubmit={handleSubmit}>
        {error && <p className="auth-alert" role="alert">{error}</p>}

        <label>
          <small>{t('email')}</small>
          <input
            autoComplete="email"
            name="email"
            required
            type="email"
          />
        </label>

        <label>
          <small>{t('password')}</small>
          <input
            autoComplete="current-password"
            name="password"
            required
            type="password"
          />
        </label>

        <a className="btn auth-reset-link" href="/forgot-password">{t('forgotPasswordLink')}</a>

        <div style={{ height: 22 }} />

        <button className="btn primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? t('signingIn') : `${t('signIn')} →`}
        </button>
      </form>

      <a className="btn" href={instructor ? '/register/instructor' : '/register'}>
        {t('createAccount')}
      </a>
    </AuthLayout>
  )

}
