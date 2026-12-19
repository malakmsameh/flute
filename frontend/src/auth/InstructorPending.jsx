import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { renderAuthLayout } from './AuthLayout'

// Show the actual application returned by the registration API.
export default function InstructorPending() {
  const { t, i18n } = useTranslation()
  const account = useSelector((state) => state.ui.instructorApplication)
  if (!account) return null
  return renderAuthLayout(t('instructorPendingTitle'), <>
      <p className="auth-description" role="status">{t('instructorApplicationReceived')}</p>
      <section className="instructor-pending-card">
        <small>{t('instructorPendingMeta', { id: account.id })}</small>
        <h2>{account.name}</h2>
        <p>{account.qualifications} · {t('submittedAt')} {new Date(account.created_at).toLocaleDateString(i18n.resolvedLanguage)}</p>
      </section>
      <a className="btn primary" href="/instructor/login">{t('instructorBackToSignIn')}</a>
  </>, t, i18n.resolvedLanguage)
}
