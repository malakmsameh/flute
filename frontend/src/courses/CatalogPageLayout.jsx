import CourseLanguageSwitch from './CourseLanguageSwitch'
import i18n from '../i18n'
import '../design/wattar-theme.css'
import './catalog-page-layout.css'

export function renderCatalogPageLayout(content, t, isAuthenticated, accountType, account) {
  const accountHref = isAuthenticated && accountType === 'student' ? '/profile' : '/login?returnTo=courses'
  return <div className="wattar-design Student catalog-page-frame">
    <header className="catalog-page-header">
      <a className="catalog-page-brand" href="/" aria-label={t('brandHome')}><span className="catalog-page-mark" aria-hidden="true"><i /><i /><i /><i /></span><strong>WATTAR</strong>{i18n.resolvedLanguage?.startsWith('ar') && <small lang="ar">وتّر</small>}</a>
      <nav className="catalog-page-nav" aria-label={t('mainNavigation')}><a href="/">{t('home')}</a><a href="#course-results" aria-current="page">{t('exploreCourses')}</a></nav>
      <div className="catalog-page-actions"><CourseLanguageSwitch /><a className="catalog-page-account" href={accountHref}>{isAuthenticated && accountType === 'student' ? account?.name || t('myProfile') : t('signIn')}</a></div>
    </header>
    {content}
  </div>
}
