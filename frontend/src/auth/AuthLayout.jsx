import './RegisterPage.css'
import AuthNavigation from './AuthNavigation'
import { useTranslation } from 'react-i18next'
import WattarLogo from '../components/WattarLogo'

export default function AuthLayout({ title, children }) {
  const { t } = useTranslation()
  return (
    <div className="auth-register-page">
      <AuthNavigation />
      <aside className="poster">
        <WattarLogo className="logo" label={t('brandHome')} />
        <small>{t('authTagline')}</small>
        <div className="slogan">{t('authSloganOne')}<br />{t('authSloganTwo')}<br />{t('authSloganThree')}</div>
        <div className="auth-record" aria-hidden="true" />
      </aside>
      <main className="register-main">
        <h1>{title}</h1>
        {children}
        <nav aria-label={t('returnToHome')}>
          <a className="btn" href="/">← {t('backToHome')}</a>
        </nav>
      </main>
    </div>
  )
}
