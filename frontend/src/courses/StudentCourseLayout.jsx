import { useTranslation } from 'react-i18next'
import CourseLanguageSwitch from './CourseLanguageSwitch'
import './student-course-layout.css'

export default function StudentCourseLayout({ page, children }) {
  const { t } = useTranslation()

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
          <a className={page === 'home' ? 'active' : ''} href="/"><span>⌂</span>{t('home')}</a>
          <a className={page === 'courses' || page === 'course' ? 'active' : ''} href="/courses"><span>◈</span>{t('exploreCourses')}</a>
        </nav>
        <hr />
        <section className="student-rail-note">
          <small>{t('learnAtYourOwnPace')}</small>
          <a href="/courses">{t('browseAllCourses')} ↗</a>
        </section>
      </aside>

      <div className="student-course-main">
        <header className="student-course-header">
          <span>{t('studentWorkspace')} <span aria-hidden="true">/</span> {page === 'course' ? t('course') : t('exploreCourses')}</span>
          <a className="student-course-search" href="/courses#catalog-search">⌕ {t('catalogSearch')} <b>↵</b></a>
          <CourseLanguageSwitch />
        </header>
        <main className="student-course-content">{children}</main>
      </div>

      <nav className="student-course-mobile-nav" aria-label={t('mainNavigation')}>
        <a href="/"><strong>⌂</strong>{t('home')}</a>
        <a href="/courses"><strong>◈</strong>{t('exploreCourses')}</a>
      </nav>
    </div>
  )
}
