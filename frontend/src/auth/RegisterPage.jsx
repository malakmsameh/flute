
import { useState } from 'react'
import { renderAuthLayout } from './AuthLayout'
import AuthRoleLinks from './AuthRoleLinks'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { registerStudent } from './authSlice'
import PasswordEyeIcon from './PasswordEyeIcon'

export default function RegisterPage() {
 const { t, i18n } = useTranslation()
 const dispatch = useDispatch()
const { status, error } = useSelector((state) => state.auth)
const isLoading = status === 'loading'
const [visiblePasswords, setVisiblePasswords] = useState({})

async function handleSubmit(event) {
  event.preventDefault()

  const formData = Object.fromEntries(
    new FormData(event.currentTarget).entries(),
  )

  try {
    await dispatch(registerStudent(formData)).unwrap()
  window.location.assign('/onboarding')
  } catch {
    // The error message is stored in the Redux state.
  }
}

  return renderAuthLayout(t('studentRegisterTitle'), <>
      <p className="auth-description">{t('studentRegisterDescription')}</p>

        <AuthRoleLinks />


        <form onSubmit={handleSubmit}>
          {error && <p className="auth-alert" role="alert">{error}</p>}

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
            <small>{t('studentAge')}</small>
            <input
              autoComplete="off"
              inputMode="numeric"
              max="120"
              min="5"
              name="age"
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

       <button className="btn primary" disabled={isLoading} type="submit">
      {isLoading ? t('creatingAccount') : `${t('createStudentAccount')} →`}
      </button>
          
        </form>

        <a className="btn" href="/login">
          {t('backToSignIn')}
        </a>
  </>, t, i18n.resolvedLanguage)
}
