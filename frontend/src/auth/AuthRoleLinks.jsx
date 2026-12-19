import { useTranslation } from 'react-i18next'

export default function AuthRoleLinks() {
  const { t } = useTranslation()
  const active = window.location.pathname === '/register/instructor' ? 'instructor' : 'student'
  return (
    <nav className="row auth-roles" aria-label={t('accountTypeLabel')}>
      <a className={active === 'student' ? 'btn primary' : 'btn'} href="/register"
        aria-current={active === 'student' ? 'page' : undefined}>
        {t('studentRole')}
      </a>
      <a className={active === 'instructor' ? 'btn primary' : 'btn'} href="/register/instructor"
        aria-current={active === 'instructor' ? 'page' : undefined}>
        {t('instructorRole')}
      </a>
    </nav>
  )
}
