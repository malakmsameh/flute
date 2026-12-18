import { useTranslation } from 'react-i18next'
import SignOutButton from '../../auth/SignOutButton'
import AdminSidebar from './AdminSidebar'

export default function AdminLayout({ title, children }) {
  const { t } = useTranslation()

  return (
    <div className="dashboard-app">
      <AdminSidebar />
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumb">
            <span>{t('administration')}</span>
            <span aria-hidden="true">/</span>
            <strong>{t(title)}</strong>
          </div>
          <div className="topbar-actions">
            <a className="role-switch" href="/instructor">{t('instructorDashboard')} <span aria-hidden="true">↗</span></a>
            <SignOutButton role="admin" />
            <span className="avatar avatar-admin" aria-label={t('administration')}>A</span>
          </div>
        </header>
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  )
}
