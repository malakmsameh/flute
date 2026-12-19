import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import SignOutButton from '../../auth/SignOutButton'
import WattarLogo from '../../components/WattarLogo'

const links = [
  { label: 'dashboard', icon: '⌂', href: '/instructor' },
  { label: 'students', icon: '♙', href: '/instructor/students' },
  { label: 'myCourses', icon: '◈', href: '/instructor/courses' },
  { label: 'lessons', icon: '▤', href: '/instructor/lessons' },
  { label: 'quizzes', icon: '◇', href: '/instructor/quizzes' },
  { label: 'agenda', icon: '▦', href: '/instructor/agenda' },
  { label: 'instructorSettings', icon: '⚙', href: '/instructor/settings' },
]

export default function InstructorSidebar({ account }) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = window.location.pathname.replace(/\/$/, '') || '/instructor'
  return <aside className="workspace-sidebar instructor-sidebar">
    <WattarLogo className="workspace-brand" label={t('brandHome')} />
    <button className="workspace-mobile-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="instructor-mobile-nav" aria-label={menuOpen ? t('closeMenu') : t('openMenu')} onClick={() => setMenuOpen((open) => !open)}><span aria-hidden="true">{menuOpen ? '×' : '☰'}</span></button>
    <p>{t('instructorWorkspace')}</p>
    <nav id="instructor-mobile-nav" className={menuOpen ? 'workspace-mobile-nav-open' : ''} aria-label={t('mainNavigation')}>
      {links.map((link) => <a className={pathname === link.href ? 'active' : ''} href={link.href} key={link.href} onClick={() => setMenuOpen(false)}><span aria-hidden="true">{link.icon}</span>{t(link.label)}</a>)}
    </nav>
    <div className="workspace-account"><small>{t('signedInAs')}</small><strong>{account?.name || t('instructorDashboard')}</strong><p>{t('approvedInstructor')}</p><SignOutButton role="instructor" /></div>
  </aside>
}
