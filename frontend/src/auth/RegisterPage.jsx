
import './RegisterPage.css'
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
   <div className="auth-register-page">
      <section className="poster">
        <a className="logo" href="/" aria-label="WATTAR home">
          <i className="mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </i>
          WATTAR
          <sub lang="ar">وتّر</sub>
        </a>

        <small>The music learning studio</small>

        <div className="slogan">
          Learn it.
          <br />
          Play it.
          <br />
          Make it yours.
        </div>

        <div className="record" />

        <small>01 / Your next sound</small>
      </section>

      <main className="register-main">
        <div className="heading between">
          <div>
            <small>New account</small>
            <h1>Start your music journey.</h1>
            <p>Choose your role and create your WATTAR profile.</p>
          </div>
        </div>

        <div className="row">
          <a className="btn primary" href="/register">
            Student
          </a>
          <a className="btn" href="/register/instructor">
            Instructor
          </a>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <p role="alert">{error}</p>}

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
      </main>
    </div>
  )
}