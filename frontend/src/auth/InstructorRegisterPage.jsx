import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'
import InstructorPending from './InstructorPending'
import AuthLayout from './AuthLayout'
import AuthRoleLinks from './AuthRoleLinks'

export default function InstructorRegisterPage() {
  const { t } = useTranslation()
  const [submitting, setSubmitting] = useState(false)
  const [application, setApplication] = useState(null)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    // FormData sends the certificate and the form fields together.
    const body = new FormData(event.currentTarget)
    if (body.get('certificate').size > 5 * 1024 * 1024) {
      setError(t('certificateSizeError'))
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const { account } = await apiRequest('/api/v1/auth/register', { method: 'POST', body })
      setApplication(account)
    } catch (err) {
      setError(err.message || t('instructorSubmitError'))
    } finally {
      setSubmitting(false)
    }

  }

  // A pending application does not start a signed-in session.
  if (application) return <InstructorPending account={application} />

  return (
    <AuthLayout title={t('instructorRegisterTitle')}>
      <p className="auth-description">{t('instructorRegisterDescription')}</p>


      <AuthRoleLinks active="instructor" />

      <form onSubmit={handleSubmit}>
        <input type="hidden" name="account_type" value="instructor" />

        <label>
          <small>{t('displayName')}</small>
          <input autoComplete="name" name="name" required type="text" />
        </label>

        <label>
          <small>{t('emailAddress')}</small>
          <input autoComplete="email" name="email" required type="email" />
        </label>

        <label>
          <small>{t('instructorPhoneLabel')}</small>
          <input autoComplete="tel" maxLength={30} name="phone" type="tel" />
        </label>

        <label>
          <small>{t('instructorSpecialtyLabel')}</small>
          <input maxLength={1000} name="qualifications" required type="text" />
        </label>

        <label>
          <small>{t('experienceYearsLabel')}</small>
          <input
            max="80"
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

        <label>
          <small>{t('instructorCertificateLabel')}</small>
          <input
            accept=".pdf,.jpg,.jpeg,.png"
            name="certificate"
            required
            type="file"
          />
        </label>

        {error && <p className="auth-alert" role="alert">{error}</p>}
        <button className="btn primary" type="submit" disabled={submitting}>
          {submitting ? t('submittingApplication') : `${t('submitForApproval')} →`}
        </button>
      </form>

      <p>{t('instructorApprovalCopy')}</p>

      <a className="btn" href="/instructor/login">
        {t('backToSignIn')}
      </a>
    </AuthLayout>

  )
}
