import { useTranslation } from 'react-i18next'

const links = [
  { label: 'adminDashboard', icon: '⌂', href: '/admin', active: true },
  { label: 'courseReviews', icon: '♫', href: '#course-reviews' },
  { label: 'instructorApplications', icon: '♙', href: '#instructor-reviews' },
]

export default function AdminSidebar() {
  const { t } = useTranslation()
  return (
    <aside className="dashboard-sidebar">
      <a className="dashboard-brand" href="/" aria-label={t('brandHome')}>
        <span className="dashboard-brand-mark">♫</span><span>{t('brand')}</span>
      </a>
      <p className="sidebar-caption">{t('administration')}</p>
      <nav className="sidebar-links" aria-label={t('mainNavigation')}>
        {links.map((link) => <a className={`sidebar-link${link.active ? ' active' : ''}`} key={link.label} href={link.href}><span className="sidebar-icon" aria-hidden="true">{link.icon}</span>{t(link.label)}</a>)}
      </nav>
      <div className="sidebar-bottom">
        <a className="sidebar-link" href="/instructor"><span className="sidebar-icon" aria-hidden="true">♙</span>{t('instructorDashboard')}</a>
        <a className="sidebar-help" href="/">{t('backToHome')} <span aria-hidden="true">↗</span></a>
      </div>
    </aside>
  )
}
