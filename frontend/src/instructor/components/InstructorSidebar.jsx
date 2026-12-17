import { useTranslation } from 'react-i18next'

const links = [
  { label: 'dashboard', icon: '⌂', href: '/instructor' },
  { label: 'myCourses', icon: '♫', href: '#my-courses' },
  { label: 'createCourse', icon: '+', href: '#course-form' },
]

export default function InstructorSidebar() {
  const { t } = useTranslation()
  return (
    <aside className="dashboard-sidebar">
      <a className="dashboard-brand" href="/" aria-label={t('brandHome')}>
        <span className="dashboard-brand-mark">♫</span><span>{t('brand')}</span>
      </a>
      <p className="sidebar-caption">{t('workspace')}</p>
      <nav className="sidebar-links" aria-label={t('mainNavigation')}>
        {links.map((link, index) => (
          <a className={`sidebar-link${index === 0 ? ' active' : ''}`} key={link.label} href={link.href}>
            <span className="sidebar-icon" aria-hidden="true">{link.icon}</span>{t(link.label)}
          </a>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <a className="sidebar-link" href="/instructor/login"><span className="sidebar-icon" aria-hidden="true">↪</span>{t('instructorSignIn')}</a>
        <a className="sidebar-link" href="/admin"><span className="sidebar-icon" aria-hidden="true">⌘</span>{t('adminDashboard')}</a>
        <a className="sidebar-help" href="/">{t('backToHome')} <span aria-hidden="true">↗</span></a>
      </div>
    </aside>
  )
}
