import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import SignOutButton from '../auth/SignOutButton'
import CourseLanguageSwitch from './CourseLanguageSwitch'
import { setStudentMenuOpen } from '../ui/uiSlice'
import './student-course-layout.css'

export function useStudentLayoutData() {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const { account, accountType, isAuthenticated } = useSelector((state) => state.auth)
  const menuOpen = useSelector((state) => state.ui.studentMenuOpen)
  const pathname = window.location.pathname.replace(/\/$/, '')
  const section = pathname.split('/')[2]
  const page = pathname === '/student/home' ? 'home'
    : pathname.startsWith('/courses') ? 'courses'
      : section === 'courses' ? 'myCourses'
      : section === 'history' ? 'history'
        : section === 'exams' ? 'exams'
          : section === 'meetings' ? 'meetings'
        : section === 'certificates' ? 'certificates'
          : section === 'payments' ? 'payments'
            : section === 'profile' ? 'profile'
              : 'learning'
  return {
    t,
    locale: i18n.resolvedLanguage?.startsWith('ar') ? 'ar' : 'en',
    page,
    studentName: accountType === 'student' ? account?.name || '' : '',
    signedIn: isAuthenticated && accountType === 'student',
    menuOpen,
    toggleMenu: () => dispatch(setStudentMenuOpen(!menuOpen)),
    closeMenu: () => dispatch(setStudentMenuOpen(false)),
  }
}

export function renderStudentCourseLayout(content, data) {
  const { t, locale, page, studentName, signedIn, menuOpen, toggleMenu, closeMenu } = data
  const links = [
    { page: 'myCourses', href: '/student/courses', label: t('myCourses'), icon: 'â—ˆ' },
    { page: 'home', href: '/student/home', label: t('home'), icon: '⌂' },
    { page: 'courses', href: '/courses', label: t('exploreCourses'), icon: '◈' },
    { page: 'learning', href: '/student/quizzes', label: t('myLearning'), icon: '▤' },
    { page: 'exams', href: '/student/exams', label: t('student.exams'), icon: '✎' },
    { page: 'meetings', href: '/student/meetings', label: t('student.meetings'), icon: '◷' },
    { page: 'payments', href: '/student/payments', label: t('pay.history'), icon: '$' },
    { page: 'certificates', href: '/student/certificates', label: t('cert.mine'), icon: '◇' },
  ]
  const currentPage = page === 'course' ? 'courses' : page
  const accountLink = { page: 'login', href: '/student/login', label: t('signIn'), icon: '↪' }

  return <div className="student-course-app">
    <aside className="student-course-rail">
      <a className="wattar-course-logo" href="/" aria-label={t('brand')}><span className="wattar-course-mark" aria-hidden="true"><i /><i /><i /><i /></span><strong>WATTAR</strong>{locale === 'ar' && <small lang="ar">وتّر</small>}</a>
      <small className="rail-label">{t('studentWorkspace')}</small>
      <nav className="student-course-nav" aria-label={t('mainNavigation')}>
        {links.map((link) => <a key={link.page} className={currentPage === link.page ? 'active' : ''} href={link.href} aria-current={currentPage === link.page ? 'page' : undefined}><span aria-hidden="true">{link.icon}</span>{link.label}</a>)}
      </nav>
      <hr />
      <small className="rail-label">{t('account')}</small>
      <section className="student-rail-note"><small>{t('learnAtYourOwnPace')}</small><a href="/courses">{t('browseAllCourses')} ↗</a></section>
      {signedIn && <div className="student-rail-account"><span>{studentName}</span><SignOutButton /></div>}
    </aside>
    <div className="student-course-main">
      <header className="student-course-header">
        <button className="student-mobile-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="student-mobile-menu" aria-label={menuOpen ? t('closeMenu') : t('openMenu')} onClick={toggleMenu}><span aria-hidden="true"><i /><i /><i /></span><small>{t('menu')}</small></button>
        <span>{t('studentWorkspace')} <span aria-hidden="true">/</span> {page === 'home' ? t('home') : page === 'course' ? t('course') : page === 'myCourses' ? t('myCourses') : page === 'learning' ? t('myLearning') : page === 'exams' ? t('student.exams') : page === 'meetings' ? t('student.meetings') : page === 'payments' ? t('pay.history') : page === 'certificates' ? t('cert.mine') : t('exploreCourses')}</span>
        <a className="student-course-search" href="/courses#catalog-search">⌕ {t('catalogSearch')} <b>↵</b></a>
        <CourseLanguageSwitch />
        {studentName && <a className="student-header-profile" href="/student/profile">{studentName}</a>}
        {menuOpen && <nav className="student-mobile-menu" id="student-mobile-menu" aria-label={t('mainNavigation')}>
          {links.map((link) => <a key={link.page} href={link.href} aria-current={currentPage === link.page ? 'page' : undefined} onClick={closeMenu}>{link.label}</a>)}
          <a href={accountLink.href} aria-current={currentPage === 'profile' ? 'page' : undefined} onClick={closeMenu}>{accountLink.label}</a>
          {signedIn && <SignOutButton />}
        </nav>}
      </header>
      <main className="student-course-content">{content}</main>
    </div>
  </div>
}
