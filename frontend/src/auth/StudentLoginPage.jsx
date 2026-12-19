import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { persistor } from '../store'
import { loginAccount } from './authSlice'
import { fetchStudentPreferences } from './preferencesSlice'
import AuthLayout from './AuthLayout'

export default function AccountLoginPage({ role = 'student', workspace = false }) {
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
    <AuthLayout title={instructor ? 'Instructor sign in' : 'Student sign in'}>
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
          <input
            autoComplete="current-password"
            name="password"
            required
            type="password"
          />
        </label>

        <a className="btn" href="/forgot-password">
          Reset password
        </a>

        <div style={{ height: 22 }} />

        <button className="btn primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Signing in...' : 'Sign in →'}
        </button>
      </form>

      <a className="btn" href={instructor ? '/register/instructor' : '/register'}>
        Create an account
      </a>
    </AuthLayout>
  )

}
