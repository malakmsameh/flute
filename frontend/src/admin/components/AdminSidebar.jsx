import { useTranslation } from 'react-i18next'

const links = [
  { label: 'adminDashboard', icon: '⌂', href: '/admin' },
  { label: 'adminUsers', icon: '♙', href: '/admin/users' },
  { label: 'adminInstructors', icon: '♬', href: '/admin/instructors' },
  { label: 'instructorApplications', icon: '✓', href: '/admin/approvals' },
  { label: 'adminCourses', icon: '◈', href: '/admin/courses' },
  { label: 'adminPayments', icon: '$', href: '/admin/payments' },
  { label: 'adminRewards', icon: '◇', href: '/admin/rewards' },
  { label: 'adminReports', icon: '▥', href: '/admin/reports' },
  { label: 'adminModeration', icon: '⚑', href: '/admin/moderation' },
]

export default function AdminSidebar() {
  const { t } = useTranslation()
  const pathname = window.location.pathname.replace(/\/$/, '') || '/admin'

  return (
    <aside className="dashboard-sidebar">
      <a className="dashboard-brand" href="/" aria-label={t('brandHome')}>
        <span className="dashboard-brand-mark" aria-hidden="true">♫</span>
        <span>{t('brand')}</span>
      </a>
      <p className="sidebar-caption">{t('administration')}</p>
      <nav className="sidebar-links" aria-label={t('mainNavigation')}>
        {links.map((link) => (
          <a
            className={`sidebar-link${pathname === link.href ? ' active' : ''}`}
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? 'page' : undefined}
          >
            <span className="sidebar-icon" aria-hidden="true">{link.icon}</span>
            {t(link.label)}
          </a>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <a className="sidebar-help" href="/">{t('backToHome')} <span aria-hidden="true">↗</span></a>
      </div>
    </aside>
  )
}
