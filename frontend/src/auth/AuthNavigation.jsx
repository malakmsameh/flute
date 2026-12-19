import { useTranslation } from 'react-i18next'
import CourseLanguageSwitch from '../courses/CourseLanguageSwitch'
import ThemeToggle from '../components/ThemeToggle'
import WattarLogo from '../components/WattarLogo'
import './auth-pages.css'

export default function AuthNavigation() {
  const { t } = useTranslation()

  return (
    <header className="auth-top-navigation">
      <WattarLogo className="auth-top-brand" label={t('brandHome')} />
      <nav aria-label={t('mainNavigation')}>
        <a href="/">{t('home')}</a>
        <a href="/courses">{t('coursesNav')}</a>
      </nav>
      <CourseLanguageSwitch />
      <ThemeToggle />
    </header>
  )
}
