import './RegisterPage.css'
import AuthNavigation from './AuthNavigation'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'

export default function InstructorRegisterPage() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget).entries())
    setLoading(true)
    setError('')
    setMessage('')

    apiRequest('/api/v1/auth/register', {
      method: 'POST',
      body: { ...fields, account_type: 'instructor', experience_years: Number(fields.experience_years) },
    }).then((result) => setMessage(result.message || t('instructorSubmittedNotice')))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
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
        <div className="heading">
            <small>{t('newAccount')}</small>
            <h1>{t('instructorRegisterTitle')}</h1>
            <p>{t('instructorRegisterDescription')}</p>
        </div>

        <div className="row">
          <a className="btn" href="/register">
            {t('student')}
          </a>
          <a className="btn primary" href="/register/instructor">
            {t('instructor')}
          </a>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <p className="auth-form-error" role="alert">{error}</p>}
          {message && <p className="auth-form-success" role="status">{message}</p>}
          <input type="hidden" name="account_type" value="instructor" />

          <label>
            <small>{t('displayName')}</small>
            <input autoComplete="name" name="name" required type="text" />
          </label>

          <label>
            <small>{t('email')}</small>
            <input autoComplete="email" name="email" required type="email" />
          </label>

          <label>
            <small>{t('phone')}</small>
            <input autoComplete="tel" name="phone" type="tel" />
          </label>

          <label>
            <small>{t('qualifications')}</small>
            <input name="qualifications" required type="text" />
          </label>

          <label>
            <small>{t('experienceYearsLabel')}</small>
            <input
              min="0"
              name="experience_years"
              required
              type="number"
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

          <button className="btn primary" disabled={loading} type="submit">
            {loading ? t('submittingApplication') : `${t('submitForReview')} →`}
          </button>
        </form>

        <p>{t('instructorApprovalCopy')}</p>

        <a className="btn" href="/instructor/login">
          {t('backToSignIn')}
        </a>
      </main>
    </div>
  )
}
