import AuthLayout from './AuthLayout'
import { useTranslation } from 'react-i18next'

// Show the actual application returned by the registration API.
export default function InstructorPending({ account }) {
  const { t, i18n } = useTranslation()
  const submittedDate = new Intl.DateTimeFormat(i18n.resolvedLanguage || 'ar', {
    dateStyle: 'medium',
  }).format(new Date(account.created_at))

  return (
    <AuthLayout title={t('instructorPendingTitle')}>
      <p className="auth-description" role="status">{t('instructorPendingDescription')}</p>
      <section className="instructor-pending-card">
        <small>{t('instructorPendingNumber', { id: account.id })}</small>
        <h2>{account.name}</h2>
        <p>{t('instructorPendingSubmitted', { specialty: account.qualifications, date: submittedDate })}</p>
      </section>
      <a className="btn primary" href="/instructor/login">{t('backToSignIn')}</a>
    </AuthLayout>
  )
}
