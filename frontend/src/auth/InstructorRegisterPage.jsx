import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'
import InstructorPending from './InstructorPending'
import { renderAuthLayout } from './AuthLayout'
import AuthRoleLinks from './AuthRoleLinks'
import PasswordEyeIcon from './PasswordEyeIcon'
import { setInstructorApplication } from '../ui/uiSlice'

function normalizeJordanPhone(value) {
  const compact = value.trim().replace(/[\s().-]/g, '')
  if (!compact) return ''
  if (!/^(?:(?:\+962|00962|962))?0?7\d{8}$/.test(compact)) return null

  let national = compact.replace(/^(?:\+962|00962|962)/, '')
  if (national.startsWith('0')) national = national.slice(1)
  return `+962${national}`
}

export default function InstructorRegisterPage() {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const [submitting, setSubmitting] = useState(false)
  const application = useSelector((state) => state.ui.instructorApplication)
  const [error, setError] = useState('')
  const [visiblePasswords, setVisiblePasswords] = useState({})

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    // FormData sends the certificate and the form fields together.
    const body = new FormData(event.currentTarget)
    const phone = normalizeJordanPhone(String(body.get('phone') || ''))
    if (phone === null) {
      setError(t('jordanPhoneError'))
      return
    }
    if (phone) body.set('phone', phone)

    if (body.get('certificate').size > 5 * 1024 * 1024) {
      setError(t('certificateTooLarge'))
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const { account } = await apiRequest('/api/v1/auth/register', { method: 'POST', body })
      dispatch(setInstructorApplication(account))
    } catch (err) {
      setError(err.message || t('instructorSubmitError'))
    } finally {
      setSubmitting(false)
    }

  }

  // A pending application does not start a signed-in session.
  if (application) return <InstructorPending />

  return renderAuthLayout(t('instructorRegisterTitle'), <>
      <p className="auth-description">{t('instructorRegisterDescription')}</p>


      <AuthRoleLinks />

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
          <small>{t('phone')}</small>
          <input autoComplete="tel" inputMode="tel" maxLength={30} name="phone" type="tel" />
        </label>

        <label>
          <small>{t('instructorTeachingSpecialty')}</small>
          <input maxLength={1000} name="qualifications" required type="text" />
        </label>

        <label>
          <small>{t('instructorExperienceYears')}</small>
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
          <span className="password-input-wrap"><input
            autoComplete="new-password"
            minLength={8}
            name="password"
            required
            type={visiblePasswords.password ? 'text' : 'password'}
          /><button className="password-visibility-toggle" type="button" aria-label={visiblePasswords.password ? t('hidePassword') : t('showPassword')} aria-pressed={Boolean(visiblePasswords.password)} onClick={() => setVisiblePasswords((current) => ({ ...current, password: !current.password }))}><PasswordEyeIcon /></button></span>
        </label>

        <label>
          <small>{t('confirmPassword')}</small>
          <span className="password-input-wrap"><input
            autoComplete="new-password"
            minLength={8}
            name="password_confirmation"
            required
            type={visiblePasswords.confirmation ? 'text' : 'password'}
          /><button className="password-visibility-toggle" type="button" aria-label={visiblePasswords.confirmation ? t('hidePassword') : t('showPassword')} aria-pressed={Boolean(visiblePasswords.confirmation)} onClick={() => setVisiblePasswords((current) => ({ ...current, confirmation: !current.confirmation }))}><PasswordEyeIcon /></button></span>
        </label>

        <label>
          <small>{t('instructorCertificate')}</small>
          <input
            accept=".pdf,.jpg,.jpeg,.png"
            name="certificate"
            required
            type="file"
          />
        </label>

        {error && <p className="auth-alert" role="alert">{error}</p>}
        <button className="btn primary" type="submit" disabled={submitting}>
          {submitting ? t('submittingApplication') : t('submitForApproval')}
        </button>
      </form>

      <p>{t('instructorApprovalPending')}</p>

      <a className="btn" href="/instructor/login">
        {t('instructorBackToSignIn')}
      </a>
  </>, t, i18n.resolvedLanguage)
}
