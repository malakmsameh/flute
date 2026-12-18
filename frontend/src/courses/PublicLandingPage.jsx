import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'
import i18n, { isLocale, saveLocale } from '../i18n'
import CourseLanguageSwitch from './CourseLanguageSwitch'
import HomeDiscovery from './HomeDiscovery'
import './public-landing.css'

export default function PublicLandingPage() {
  const { t } = useTranslation()
  const locale = i18n.resolvedLanguage || 'ar'
  const features = t('features', { returnObjects: true })

  useEffect(() => {
    document.title = t('pageTitle')
    saveLocale(locale)
  }, [locale, t])

  useEffect(() => {
    let active = true

    apiRequest('/api/preferences/locale')
      .then(async (preference) => {
        if (active && preference.authenticated && isLocale(preference.locale)) {
          saveLocale(preference.locale)
          await i18n.changeLanguage(preference.locale)
        }
      })
      .catch(() => {})

    function refreshLocale() {
      apiRequest('/api/preferences/locale')
        .then(async (preference) => {
          if (preference.authenticated && isLocale(preference.locale)) {
            saveLocale(preference.locale)
            await i18n.changeLanguage(preference.locale)
          }
        })
        .catch(() => {})
    }

    window.addEventListener('focus', refreshLocale)
    window.addEventListener('watter:authenticated', refreshLocale)

    return () => {
      active = false
      window.removeEventListener('focus', refreshLocale)
      window.removeEventListener('watter:authenticated', refreshLocale)
    }
  }, [])

  return (
    <main className="public-landing">
      <header className="public-header">
        <a className="public-brand" href="/" aria-label={t('brandHome')}>
          <span className="public-brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <strong>WATTAR</strong>
          <small lang="ar">وتّر</small>
        </a>
        <nav className="public-navigation" aria-label={t('mainNavigation')}>
          <a href="/courses">{t('coursesNav')}</a>
          <a href="#how-it-works">{t('howItWorksNav')}</a>
          <a href="/student/home">{t('home')}</a>
          <a href="/instructor/login">{t('instructorSignIn')}</a>
          <a href="/admin/login">{t('adminSignIn')}</a>
        </nav>
        <div className="public-account-actions">
          <CourseLanguageSwitch />
          <a className="public-sign-in" href="/student/login">{t('student.signIn')}</a>
          <a className="public-register" href="/register">{t('createAccount')}</a>
        </div>
      </header>

      <div className="public-content">
        <section className="public-hero">
          <div className="public-hero-copy">
            <p className="public-eyebrow">{t('eyebrow')}</p>
            <h1>{t('heroTitle')}</h1>
            <p className="public-hero-description">{t('heroDescription')}</p>
            <div className="public-hero-actions">
              <a className="public-primary-button" href="/courses">{t('exploreCourses')} <span aria-hidden="true">↗</span></a>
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
        </footer>
      </div>
    </main>
  )
}
