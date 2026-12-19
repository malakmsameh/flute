import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import SignOutButton from '../../auth/SignOutButton'

const links = [
  { label: 'dashboard', icon: '⌂', href: '/instructor' },
  { label: 'students', icon: '♙', href: '/instructor/students' },
  { label: 'myCourses', icon: '◈', href: '/instructor/courses' },
  { label: 'lessons', icon: '▤', href: '/instructor/lessons' },
  { label: 'quizzes', icon: '◇', href: '/instructor/quizzes' },
  { label: 'agenda', icon: '▦', href: '/instructor/agenda' },
  { label: 'instructorSettings', icon: '⚙', href: '/instructor/settings' },
]

export default function InstructorSidebar() {
  const { t } = useTranslation()
  const account = useSelector((state) => state.instructorDashboard.account)
  const pathname = window.location.pathname.replace(/\/$/, '') || '/instructor'
  return <aside className="workspace-sidebar instructor-sidebar">
    <a className="workspace-brand" href="/" aria-label={t('brandHome')}><span className="workspace-wave-mark" aria-hidden="true"><i /><i /><i /><i /></span><span>{t('brand')}</span></a>
    <p>{t('instructorWorkspace')}</p>
    <nav aria-label={t('mainNavigation')}>
      {links.map((link) => <a className={pathname === link.href ? 'active' : ''} href={link.href} key={link.href}><span aria-hidden="true">{link.icon}</span>{t(link.label)}</a>)}
    </nav>
    <div className="workspace-account"><small>{t('signedInAs')}</small><strong>{account?.name || t('instructorDashboard')}</strong><p>{t('approvedInstructor')}</p><SignOutButton /></div>
  </aside>
}
