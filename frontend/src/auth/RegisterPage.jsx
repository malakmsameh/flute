
import AuthLayout from './AuthLayout'
import AuthRoleLinks from './AuthRoleLinks'
import { useDispatch, useSelector } from 'react-redux'
import { registerStudent } from './authSlice'
import { persistor } from '../store'

export default function RegisterPage() {
 const dispatch = useDispatch()
const { status, error } = useSelector((state) => state.auth)
const isLoading = status === 'loading'

async function handleSubmit(event) {
  event.preventDefault()

  const formData = Object.fromEntries(
    new FormData(event.currentTarget).entries(),
  )

  try {
    await dispatch(registerStudent(formData)).unwrap()
    await persistor.flush()
  window.location.assign('/onboarding')
  } catch {
    // The error message is stored in the Redux state.
  }
}

  return (
    <AuthLayout title="Start your music journey.">
      <p className="auth-description">Choose your role and create your WATTAR profile.</p>

        <AuthRoleLinks active="student" />

        <form onSubmit={handleSubmit}>
          {error && <p className="auth-alert" role="alert">{error}</p>}

{status === 'succeeded' && (
  <p role="status">Account created. Onboarding is the next step.</p>
)}
          <input type="hidden" name="account_type" value="student" />

          <label>
            <small>Display name</small>
            <input
              autoComplete="name"
              name="name"
              required
              type="text"
            />
          </label>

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
              autoComplete="new-password"
              minLength={8}
              name="password"
              required
              type="password"
            />
          </label>

          <label>
            <small>Confirm password</small>
            <input
              autoComplete="new-password"
              minLength={8}
              name="password_confirmation"
              required
              type="password"
            />
          </label>

       <button className="btn primary" disabled={isLoading} type="submit">
      {isLoading ? 'Creating account...' : 'Create student account →'}
      </button>
          
        </form>

        <a className="btn" href="/login">
          Back to sign in
        </a>
    </AuthLayout>
  )
}
