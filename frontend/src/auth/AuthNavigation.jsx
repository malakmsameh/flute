import { useTranslation } from 'react-i18next'
import CourseLanguageSwitch from '../courses/CourseLanguageSwitch'
import './auth-pages.css'

export default function AuthNavigation() {
  const { t, i18n } = useTranslation()

  return (
    <header className="auth-top-navigation">
      <a className="auth-top-brand" href="/" aria-label={t('brandHome')}>
        <span className="auth-top-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        <strong>WATTAR</strong>{i18n.resolvedLanguage?.startsWith('ar') && <small lang="ar">وتر</small>}
      </a>
      <nav aria-label={t('mainNavigation')}>
        <a href="/">{t('home')}</a>
        <a href="/courses">{t('coursesNav')}</a>
      </nav>
      <CourseLanguageSwitch />
    </header>
  )
}
