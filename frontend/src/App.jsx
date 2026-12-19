import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { isLocale, readLocale, saveLocale } from './i18n'
import InstructorDashboard from './instructor/pages/InstructorDashboard'
import AdminDashboard from './admin/pages/AdminDashboard'
import AdminLoginPage from './admin/pages/AdminLoginPage'
import AdminResourcePage from './admin/pages/AdminResourcePage'
import AdminApprovalsPage from './admin/pages/AdminApprovalsPage'
import WorkspacePage from './workspace/WorkspacePage'
import VerifyCertificatePage from './certificates/pages/VerifyCertificatePage'
import StudentApp from './student/StudentApp'
import StudentCourseHomePage from './courses/StudentCourseHomePage'
import CourseCatalogPage from './courses/CourseCatalogPage'
import CourseDetailsPage from './courses/CourseDetailsPage'
import HomeDiscovery from './courses/HomeDiscovery'
import StudentProfilePage from './auth/StudentProfilePage'
import RegisterPage from './auth/RegisterPage'
import InstructorRegisterPage from './auth/InstructorRegisterPage'
import AccountLoginPage from './auth/StudentLoginPage'
import StudentOnboardingPage from './auth/StudentOnboardingPage'
import StudentAccountActions from './auth/StudentAccountActions'
import StudentCoursesLink from './auth/StudentCoursesLink'
import ThemeToggle from './components/ThemeToggle'
import WattarLogo from './components/WattarLogo'
import InstructorSettingsPage from './instructor/pages/InstructorSettingsPage'
import PasswordRecoveryPage from './auth/PasswordRecoveryPage'
import './App.css'
import './dashboard.css'

function csrfToken() {
  const token = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    ?.slice('XSRF-TOKEN='.length)

  return token ? decodeURIComponent(token) : ''
}

function App() {
  const { i18n: activeI18n } = useTranslation()
  const locale = activeI18n.resolvedLanguage || readLocale()
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/certificates/verify') return <VerifyCertificatePage />
  if (path === '/student/home') return <StudentCourseHomePage />
  if (path === '/profile') return <StudentProfilePage />
  if (path === '/student/login') return <AccountLoginPage workspace />
  if (path === '/student' || path.startsWith('/student/')) return <StudentApp path={path} />
  const courseDetailsMatch = path.match(/^\/courses\/(\d+)$/)
  //dana register : Show the student registration page.
  if (path === '/register') return <RegisterPage />
  if (path === '/forgot-password') return <PasswordRecoveryPage />
  if (path === '/reset-password') return <PasswordRecoveryPage reset />
  // Show the instructor registration page.
if (path === '/register/instructor') return <InstructorRegisterPage />
// Show the student login page.
if (path === '/login') return <AccountLoginPage />
// Show the student onboarding page.
if (path === '/onboarding') return <StudentOnboardingPage />
  
  if (courseDetailsMatch) return <CourseDetailsPage courseId={courseDetailsMatch[1]} />
  if (path === '/courses' || path === '/explore') return <CourseCatalogPage />
  if (path === '/instructor/login') return <AccountLoginPage role="instructor" />
  if (path === '/admin/login') return <AdminLoginPage />
  if (path === '/instructor/courses') return <InstructorDashboard mode="courses" />
  if (path === '/instructor/lessons') return <InstructorDashboard mode="lessons" />
  if (path === '/instructor/quizzes') return <InstructorDashboard mode="quizzes" />
  if (path === '/instructor/settings') return <InstructorSettingsPage />
  if (path === '/instructor/analytics') return <InstructorDashboard mode="analytics" />
  if (path === '/instructor') return <InstructorDashboard mode="overview" />
  if (path === '/instructor/students' || path === '/instructor/agenda' || path === '/instructor/pending') {
    return <WorkspacePage page={path.split('/')[2]} />
  }
  if (path === '/admin/approvals') return <AdminApprovalsPage />
  if (path === '/admin') return <AdminDashboard />
  if (path.startsWith('/admin/')) {
    const resource = path.split('/')[2]
    return <AdminResourcePage resource={resource === 'users' ? 'students' : resource} />
  }
  return <LandingPage />
}

function LandingPage() {
  const { t } = useTranslation()
  const locale = i18n.resolvedLanguage || 'ar'
  const [menuOpen, setMenuOpen] = useState(false)
  const [syncError, setSyncError] = useState(false)
  const features = t('features', { returnObjects: true })

  const refreshAccountLocale = useCallback(async () => {
    try {
      const response = await fetch('/api/preferences/locale', {
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'X-Locale': readLocale(),
        },
      })

      if (!response.ok) {
        throw new Error('Unable to load locale preference')
      }

      const preference = await response.json()
      if (preference.authenticated && isLocale(preference.locale)) {
        saveLocale(preference.locale)
        await i18n.changeLanguage(preference.locale)
      }
      setSyncError(false)
    } catch {
      setSyncError(true)
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    document.title = t('pageTitle')
    saveLocale(locale)
  }, [locale, t])

  useEffect(() => {
    const initialSync = window.setTimeout(() => {
      void refreshAccountLocale()
    }, 0)
    window.addEventListener('focus', refreshAccountLocale)
    window.addEventListener('watter:authenticated', refreshAccountLocale)

    return () => {
      window.clearTimeout(initialSync)
      window.removeEventListener('focus', refreshAccountLocale)
      window.removeEventListener('watter:authenticated', refreshAccountLocale)
    }
  }, [refreshAccountLocale])

  async function changeLocale(nextLocale) {
    if (nextLocale === locale) {
      return
    }

    await i18n.changeLanguage(nextLocale)
    saveLocale(nextLocale)
    setSyncError(false)

    try {
      const response = await fetch('/api/preferences/locale', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Locale': nextLocale,
          'X-XSRF-TOKEN': csrfToken(),
        },
        body: JSON.stringify({ locale: nextLocale }),
      })

      if (!response.ok) {
        throw new Error('Unable to save locale preference')
      }
    } catch {
      setSyncError(true)
    }
  }

  return (
    <main className="site-shell">
      <header className="site-header">
        <WattarLogo className="brand" label={t('brandHome')} />
        <button
          className="site-menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="site-main-nav"
          aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
          <span>{t('menu')}</span>
        </button>
        <nav
          className={`main-nav${menuOpen ? ' main-nav-open' : ''}`}
          id="site-main-nav"
          aria-label={t('mainNavigation')}
        >
          <a href="/courses" onClick={() => setMenuOpen(false)}>{t('coursesNav')}</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>{t('howItWorksNav')}</a>
          <a href="/instructor" onClick={() => setMenuOpen(false)}>{t('instructorDashboard')}</a>
          <a href="/admin" onClick={() => setMenuOpen(false)}>{t('adminDashboard')}</a>
          <a href="/student" onClick={() => setMenuOpen(false)}>{t('studentWorkspace')}</a>
          <a href="/instructor/login" onClick={() => setMenuOpen(false)}>{t('instructorSignIn')}</a>
          <a href="/admin/login" onClick={() => setMenuOpen(false)}>{t('adminSignIn')}</a>
        </nav>
        <button
          className="language-switch"
          type="button"
          aria-label={t('switchLanguage')}
          onClick={() => void changeLocale(locale === 'ar' ? 'en' : 'ar')}
        >
          <span aria-hidden="true">文</span>
          {locale === 'ar' ? t('english') : t('arabic')}
        </button>
        <ThemeToggle />
      </header>
      <StudentAccountActions showSignIn />

      {syncError && (
        <p className="sync-error" role="status" aria-live="polite">
          {t('syncError')}
        </p>
      )}

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{t('eyebrow')}</p>
          <h1>{t('heroTitle')}</h1>
          <p className="hero-description">{t('heroDescription')}</p>
          <StudentCoursesLink />
        </div>
        <div className="hero-art" aria-label={t('musicIllustration')} role="img">
          <span className="music-note note-one" aria-hidden="true">♫</span>
          <span className="music-note note-two" aria-hidden="true">♪</span>
          <div className="record">
            <div className="record-label">{t('recordLabel')}</div>
          </div>
          <div className="art-caption">{t('artCaption')}</div>
        </div>
      </section>

      <section className="intro" id="courses">
        <div>
          <p className="eyebrow">{t('learnAtYourPace')}</p>
          <h2>{t('coursesTitle')}</h2>
        </div>
        <p className="section-description">{t('coursesDescription')}</p>
      </section>

      <HomeDiscovery />

      <section className="feature-grid" id="how-it-works" aria-label={t('featuresLabel')}>
        {features.map((feature, index) => (
          <article className="feature-card" key={feature.title}>
            <span className="feature-number">
              {new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(index + 1)}
            </span>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </article>
        ))}
      </section>

      <footer className="site-footer">
        <span>{t('footerBrand')}</span>
        <span>{t('footerMessage')}</span>
      </footer>
    </main>
  )
}

export default App

