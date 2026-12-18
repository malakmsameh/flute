
import './RegisterPage.css'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { registerStudent } from './authSlice'
import { persistor } from '../store'
import AuthNavigation from './AuthNavigation'

export default function RegisterPage() {
 const { t } = useTranslation()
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
   <div className="student-register-page">
      <AuthNavigation />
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
            <small>{t('newAccount')}</small>
            <h1>{t('studentRegisterTitle')}</h1>
            <p>{t('studentRegisterDescription')}</p>
          </div>
        </div>

        <div className="row">
          <a className="btn primary" href="/register">
            {t('student')}
          </a>
          <a className="btn" href="/register/instructor">
            {t('instructor')}
          </a>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <p role="alert">{error}</p>}

{status === 'succeeded' && (
  <p role="status">{t('studentAccountCreated')}</p>
)}
          <input type="hidden" name="account_type" value="student" />

          <label>
            <small>{t('displayName')}</small>
            <input
              autoComplete="name"
              name="name"
              required
              type="text"
            />
          </label>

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
              autoComplete="new-password"
              minLength={8}
              name="password"
              required
              type="password"
            />
          </label>

          <label>
            <small>{t('confirmPassword')}</small>
            <input
              autoComplete="new-password"
              minLength={8}
              name="password_confirmation"
              required
              type="password"
            />
          </label>

       <button className="btn primary" disabled={isLoading} type="submit">
      {isLoading ? t('creatingAccount') : `${t('createStudentAccount')} →`}
      </button>
          
        </form>

        <a className="btn" href="/login">
          {t('backToSignIn')}
        </a>
      </main>
    </div>
  )
}
