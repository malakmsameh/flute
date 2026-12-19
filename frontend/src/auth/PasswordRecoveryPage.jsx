import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'
import AuthLayout from './AuthLayout'

const roles = ['student', 'instructor', 'admin']

export default function PasswordRecoveryPage({ reset = false }) {
  const { t } = useTranslation()
  const params = new URLSearchParams(window.location.search)
  const [role, setRole] = useState(params.get('account_type') || 'student')
  const [email, setEmail] = useState(params.get('email') || '')
  const [token, setToken] = useState(params.get('token') || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)
    const values = Object.fromEntries(new FormData(event.currentTarget))
    try {
      const response = await apiRequest(`/api/v1/auth/${reset ? 'reset-password' : 'forgot-password'}`, {
        method: 'POST',
        body: reset
          ? { ...values, account_type: role, email, token }
          : { account_type: role, email },
      })
      setMessage(response.message || t(reset ? 'passwordResetDone' : 'passwordResetSent'))
      if (reset) window.setTimeout(() => window.location.assign(role === 'instructor' ? '/instructor/login' : role === 'admin' ? '/admin/login' : '/student/login'), 1200)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return <AuthLayout title={t(reset ? 'resetPasswordTitle' : 'forgotPasswordTitle')}>
    <p className="auth-description">{t(reset ? 'resetPasswordDescription' : 'forgotPasswordDescription')}</p>
    <form onSubmit={submit}>
      {error && <p className="auth-alert" role="alert">{error}</p>}
      {message && <p className="auth-form-success" role="status">{message}</p>}
      <label><small>{t('accountType')}</small><select className="auth-select" value={role} onChange={(event) => setRole(event.target.value)}>{roles.map((item) => <option key={item} value={item}>{t(`accountRole_${item}`)}</option>)}</select></label>
      <label><small>{t('email')}</small><input autoComplete="email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      {reset && <>
        <label><small>{t('resetToken')}</small><input required value={token} onChange={(event) => setToken(event.target.value)} /></label>
        <label><small>{t('newPassword')}</small><input autoComplete="new-password" minLength="8" name="password" required type="password" /></label>
        <label><small>{t('confirmPassword')}</small><input autoComplete="new-password" minLength="8" name="password_confirmation" required type="password" /></label>
      </>}
      <button className="btn primary" disabled={saving} type="submit">{saving ? t('saving') : t(reset ? 'saveNewPassword' : 'sendResetLink')}</button>
    </form>
    <a className="btn" href={role === 'instructor' ? '/instructor/login' : role === 'admin' ? '/admin/login' : '/student/login'}>{t('backToSignIn')}</a>
  </AuthLayout>
}
