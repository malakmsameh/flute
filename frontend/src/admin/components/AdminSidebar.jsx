import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import SignOutButton from '../../auth/SignOutButton'
import WattarLogo from '../../components/WattarLogo'

const links = [
  { label: 'adminDashboard', icon: '◷', href: '/admin' },
  { label: 'adminUsers', icon: '♙', href: '/admin/users' },
  { label: 'adminInstructors', icon: '♬', href: '/admin/instructors' },
  { label: 'instructorApplications', icon: '✓', href: '/admin/approvals' },
  { label: 'adminCourses', icon: '◈', href: '/admin/courses' },
  { label: 'adminPayments', icon: '$', href: '/admin/payments' },
  { label: 'adminRewards', icon: '◇', href: '/admin/rewards' },
  { label: 'adminReports', icon: '▧', href: '/admin/reports' },
]

export default function AdminSidebar({ account }) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = window.location.pathname.replace(/\/$/, '') || '/admin'

  return (
    <aside className="workspace-sidebar admin-sidebar">
      <WattarLogo className="workspace-brand" label={t('brandHome')} />
      <button className="workspace-mobile-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="admin-mobile-nav" aria-label={menuOpen ? t('closeMenu') : t('openMenu')} onClick={() => setMenuOpen((open) => !open)}><span aria-hidden="true">{menuOpen ? '×' : '☰'}</span></button>
      <p>{t('administration')}</p>
      <nav id="admin-mobile-nav" className={menuOpen ? 'workspace-mobile-nav-open' : ''} aria-label={t('mainNavigation')}>
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== '/admin' && pathname.startsWith(`${link.href}/`))
          return (
            <a className={isActive ? 'active' : ''} href={link.href} key={link.href} aria-current={isActive ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
              <span aria-hidden="true">{link.icon}</span>
              {t(link.label)}
            </a>
          )
        })}
      </nav>
      <div className="workspace-account">
        <small>{t('signedInAs')}</small>
        <strong>{account?.name || t('adminDashboard')}</strong>
        <p>{t('administration')}</p>
        <SignOutButton role="admin" />
      </div>
    </aside>
  )
}
