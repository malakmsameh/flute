import { useTranslation } from 'react-i18next'

const links = [
  { label: 'adminDashboard', icon: '⌂', href: '/admin', active: true },
  { label: 'adminCourses', icon: '♫', href: '/admin/courses' },
  { label: 'adminInstructors', icon: '♙', href: '/admin/instructors' },
  { label: 'adminStudents', icon: '♧', href: '/admin/students' },
  { label: 'adminCategories', icon: '◈', href: '/admin/categories' },
  { label: 'adminPayments', icon: '◉', href: '/admin/payments' },
  { label: 'courseReviews', icon: '♫', href: '/admin#course-reviews' },
  { label: 'instructorApplications', icon: '♙', href: '/admin#instructor-reviews' },
]

export default function AdminSidebar() {
  const { t } = useTranslation()
  const pathname = window.location.pathname.replace(/\/$/, '')
  return (
    <aside className="dashboard-sidebar">
      <a className="dashboard-brand" href="/" aria-label={t('brandHome')}>
        <span className="dashboard-brand-mark">♫</span><span>{t('brand')}</span>
      </a>
      <p className="sidebar-caption">{t('administration')}</p>
      <nav className="sidebar-links" aria-label={t('mainNavigation')}>
        {links.map((link) => {
          const active = link.href === '/admin' ? pathname === '/admin' : pathname === link.href.split('#')[0]
          return <a className={`sidebar-link${active ? ' active' : ''}`} key={link.label} href={link.href}><span className="sidebar-icon" aria-hidden="true">{link.icon}</span>{t(link.label)}</a>
        })}
      </nav>
      <div className="sidebar-bottom">
        <a className="sidebar-link" href="/admin/login"><span className="sidebar-icon" aria-hidden="true">↪</span>{t('adminSignIn')}</a>
        <a className="sidebar-link" href="/instructor"><span className="sidebar-icon" aria-hidden="true">♙</span>{t('instructorDashboard')}</a>
        <a className="sidebar-help" href="/">{t('backToHome')} <span aria-hidden="true">↗</span></a>
      </div>
    </aside>
  )
}
