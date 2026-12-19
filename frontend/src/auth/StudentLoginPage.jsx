import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { loginAccount } from './authSlice'
import { fetchStudentPreferences } from './preferencesSlice'
import { renderAuthLayout } from './AuthLayout'
import PasswordEyeIcon from './PasswordEyeIcon'
import { catalogUrlForPreferences } from '../courses/catalogPreferences'

export default function AccountLoginPage() {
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
      setError(
        typeof requestError === 'string'
          ? requestError
          : requestError?.message || 'Unable to sign in. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return renderAuthLayout(instructor ? 'Instructor sign in' : 'Student sign in', <>
      <p className="auth-description">{instructor ? 'Open your teaching dashboard.' : 'Pick up where you left off.'}</p>

      <nav className="row auth-roles" aria-label="Sign in as">
        <a href="/login" aria-current={!instructor ? 'page' : undefined} className={instructor ? 'btn' : 'btn primary'}>Student</a>
        <a href="/instructor/login" aria-current={instructor ? 'page' : undefined} className={instructor ? 'btn primary' : 'btn'}>Instructor</a>
      </nav>

      <form onSubmit={handleSubmit}>
        {error && <p className="auth-alert" role="alert">{error}</p>}

        <label>
          <small>Email address</small>
          <input
            autoComplete="email"
            name="email"
            required
            type="email"
          />
        </label>

        <label>
          <small>Password</small>
          <span className="password-input-wrap"><input
            autoComplete="current-password"
            name="password"
            required
            type={showPassword ? 'text' : 'password'}
          /><button className="password-visibility-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}><PasswordEyeIcon /></button></span>
        </label>

        <div style={{ height: 22 }} />

        <button className="btn primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Signing in...' : 'Sign in →'}
        </button>
      </form>

      <a className="btn" href={instructor ? '/register/instructor' : '/register'}>
        Create an account
      </a>
  </>)

}
