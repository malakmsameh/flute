import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import StudentCoursesLink from '../auth/StudentCoursesLink'
import CourseLanguageSwitch from './CourseLanguageSwitch'
import HomeDiscovery from './HomeDiscovery'
import './public-landing.css'

export default function PublicLandingPage() {
  const { t, i18n } = useTranslation()
  const { isAuthenticated, accountType, account } = useSelector((state) => state.auth)
  const locale = useSelector((state) => state.ui.locale)
  const features = t('features', { returnObjects: true })
  const courseHref = isAuthenticated && accountType === 'student' ? '/courses' : '/login?returnTo=courses'
  const accountHref = isAuthenticated
    ? accountType === 'admin' ? '/admin' : accountType === 'instructor' ? '/instructor' : '/profile'
    : '/login'

  useEffect(() => {
    document.title = t('pageTitle')
  }, [locale, t])

  return (
    <main className="public-landing">
      <header className="public-header">
        <a className="public-brand" href="/" aria-label={t('brandHome')}>
          <span className="public-brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <strong>WATTAR</strong>
          {i18n.resolvedLanguage?.startsWith('ar') && <small lang="ar">وتّر</small>}
        </a>
        <nav className="public-navigation" aria-label={t('mainNavigation')}>
          <a href={courseHref}>{t('coursesNav')}</a>
          <a href="#how-it-works">{t('howItWorksNav')}</a>
          <a href="/register/instructor">{t('teachOnWattar')}</a>
        </nav>
        <div className="public-account-actions">
          <CourseLanguageSwitch />
          <a className="public-sign-in" href={accountHref}>{isAuthenticated ? account?.name || t('myProfile') : t('student.signIn')}</a>
          {!isAuthenticated && <a className="public-register" href="/register">{t('createAccount')}</a>}
        </div>
      </header>

      <div className="public-content">
        <section className="public-hero">
          <div className="public-hero-copy">
            <p className="public-eyebrow">{t('eyebrow')}</p>
            <h1>{t('heroTitle')}</h1>
            <p className="public-hero-description">{t('heroDescription')}</p>
            <div className="public-hero-actions">
              <StudentCoursesLink />
              <a className="public-secondary-link" href="/register">{t('createAccount')}</a>
            </div>
          </div>
          <div className="public-hero-art" role="img" aria-label={t('musicIllustration')}>
            <span className="public-note public-note-one" aria-hidden="true">♫</span>
            <span className="public-note public-note-two" aria-hidden="true">♪</span>
            <div className="public-record"><div className="public-record-label">{t('recordLabel')}</div></div>
            <span className="public-art-caption">{t('artCaption')}</span>
          </div>
        </section>

        <section className="public-discovery" id="courses">
          <div className="public-section-heading">
            <div>
              <p className="public-eyebrow">{t('learnAtYourPace')}</p>
              <h2>{t('coursesTitle')}</h2>
            </div>
            <p>{t('coursesDescription')}</p>
          </div>
          <HomeDiscovery />
        </section>

        <section className="public-feature-section" id="how-it-works" aria-label={t('featuresLabel')}>
          {features.map((feature, index) => (
            <article className="public-feature-card" key={feature.title}>
              <span>{new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(index + 1)}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </section>

        <footer className="public-footer">
          <strong>{t('footerBrand')}</strong>
          <span>{t('footerMessage')}</span>
          <nav className="public-footer-links" aria-label={t('account')}>
            <a href="/instructor/login">{t('instructorSignIn')}</a>
            <a href="/admin/login">{t('adminSignIn')}</a>
          </nav>
        </footer>
      </div>
    </main>
  )
}
