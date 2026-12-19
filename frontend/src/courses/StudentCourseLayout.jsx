import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import SignOutButton from '../auth/SignOutButton'
import ThemeToggle from '../components/ThemeToggle'
import WattarLogo from '../components/WattarLogo'
import StudentNotifications from '../student/components/StudentNotifications'
import './student-course-layout.css'

export default function StudentCourseLayout({ page, children, homeHref = '/', studentName = '', signedIn = false }) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [
    { page: 'home', href: homeHref, label: t('home'), icon: '⌂' },
    { page: 'courses', href: '/courses', label: t('exploreCourses'), icon: '◈' },
    { page: 'learning', href: '/student/quizzes', label: t('myLearning'), icon: '▤' },
    { page: 'practice', href: '/student/practice', label: t('practice.nav'), icon: '♫' },
    { page: 'history', href: '/student/history', label: t('student.history'), icon: '↺' },
    { page: 'payments', href: '/student/payments', label: t('pay.history'), icon: '$' },
    { page: 'certificates', href: '/student/certificates', label: t('cert.mine'), icon: '◇' },
    { page: 'rewards', href: '/student/rewards', label: t('rewards.nav'), icon: '✦' },
  ]
  const currentPage = page === 'course' ? 'courses' : page
  const accountLink = signedIn
    ? { page: 'profile', href: '/student/profile', label: t('myProfile'), icon: '◉' }
    : { page: 'login', href: '/student/login', label: t('signIn'), icon: '↪' }

  return (
    <div className="student-course-app">
      <aside className="student-course-rail">
        <WattarLogo className="wattar-course-logo" label={t('brandHome')} />
        <small className="rail-label">{t('studentWorkspace')}</small>
        <nav className="student-course-nav" aria-label={t('mainNavigation')}>
          {links.map((link) => <a key={link.page} className={currentPage === link.page ? 'active' : ''}
            href={link.href} aria-current={currentPage === link.page ? 'page' : undefined}>
            <span aria-hidden="true">{link.icon}</span>{link.label}
          </a>)}
        </nav>
        <hr />
        <small className="rail-label">{t('account')}</small>
        <nav className="student-course-nav" aria-label={t('account')}>
          <a className={currentPage === 'profile' ? 'active' : ''} href={accountLink.href}
            aria-current={currentPage === 'profile' ? 'page' : undefined}>
            <span aria-hidden="true">{accountLink.icon}</span>{accountLink.label}
          </a>
        </nav>
        <section className="student-rail-note">
          <small>{t('learnAtYourOwnPace')}</small>
          <a href="/courses">{t('browseAllCourses')} ↗</a>
        </section>
        {signedIn && <div className="student-rail-account">
          <span>{studentName}</span>
          <SignOutButton role="student" />
        </div>}
      </aside>

      <div className="student-course-main">
        <header className="student-course-header">
          <button
            className="student-mobile-menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="student-mobile-menu"
            aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true"><i /><i /><i /></span>
            <small>{t('menu')}</small>
          </button>
          <span>{t('studentWorkspace')} <span aria-hidden="true">/</span> {page === 'home' ? t('home') : page === 'course' ? t('course') : page === 'profile' ? t('myProfile') : page === 'learning' ? t('myLearning') : page === 'history' ? t('student.history') : page === 'certificates' ? t('cert.mine') : page === 'rewards' ? t('rewards.nav') : page === 'practice' ? t('practice.nav') : t('exploreCourses')}</span>
          <a className="student-course-search" href="/courses#catalog-search">⌕ {t('catalogSearch')} <b>↵</b></a>
          {signedIn && <StudentNotifications />}
          <ThemeToggle />
          {studentName && <a className="student-header-profile" href="/student/profile">{studentName}</a>}
          {menuOpen && <nav className="student-mobile-menu" id="student-mobile-menu" aria-label={t('mainNavigation')}>
            {links.map((link) => <a key={link.page} href={link.href} aria-current={currentPage === link.page ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}>{link.label}</a>)}
            <a href={accountLink.href} aria-current={currentPage === 'profile' ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}>{accountLink.label}</a>
            {signedIn && <SignOutButton role="student" />}
          </nav>}
        </header>
        <main className="student-course-content">{children}</main>
        <nav className="student-mobile-bottom-nav" aria-label={t('mainNavigation')}>
          {links.slice(0, 4).map((link) => (
            <a key={link.page} href={link.href} aria-current={currentPage === link.page ? 'page' : undefined}>
              <span aria-hidden="true">{link.icon}</span>
              <small>{link.label}</small>
            </a>
          ))}
        </nav>
      </div>
    </div>
  )
}
