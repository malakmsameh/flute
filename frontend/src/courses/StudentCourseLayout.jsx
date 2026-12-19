import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import CourseLanguageSwitch from './CourseLanguageSwitch'
import './student-course-layout.css'

export default function StudentCourseLayout({ page, children, homeHref = '/' }) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="student-course-app">
      <aside className="student-course-rail">
        <a className="wattar-course-logo" href="/" aria-label={t('brand')}>
          <span className="wattar-course-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <strong>WATTAR</strong>
          <small lang="ar">وتّر</small>
        </a>
        <small className="rail-label">{t('studentWorkspace')}</small>
        <nav className="student-course-nav" aria-label={t('mainNavigation')}>
          <a className={page === 'home' ? 'active' : ''} href={homeHref}><span>⌂</span>{t('home')}</a>
          <a className={page === 'courses' || page === 'course' ? 'active' : ''} href="/courses"><span>◈</span>{t('exploreCourses')}</a>
          {page === 'home' && <a href="/student/payments">{t('pay.history')}</a>}
          {page === 'home' && <a href="/student/certificates">{t('cert.mine')}</a>}
        </nav>
        <hr />
        <section className="student-rail-note">
          <small>{t('learnAtYourOwnPace')}</small>
          <a href="/courses">{t('browseAllCourses')} ↗</a>
        </section>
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
          <span>{t('studentWorkspace')} <span aria-hidden="true">/</span> {page === 'home' ? t('home') : page === 'course' ? t('course') : t('exploreCourses')}</span>
          <a className="student-course-search" href="/courses#catalog-search">⌕ {t('catalogSearch')} <b>↵</b></a>
          <CourseLanguageSwitch />
        </header>
        {menuOpen && (
          <nav className="student-mobile-menu" id="student-mobile-menu" aria-label={t('mainNavigation')}>
            <a href={homeHref} onClick={() => setMenuOpen(false)}>{t('home')}</a>
            <a href="/courses" onClick={() => setMenuOpen(false)}>{t('exploreCourses')}</a>
            {page === 'home' && <a href="/student/payments">{t('pay.history')}</a>}
            {page === 'home' && <a href="/student/certificates">{t('cert.mine')}</a>}
          </nav>
        )}
        <main className="student-course-content">{children}</main>
      </div>
    </div>
  )
}
