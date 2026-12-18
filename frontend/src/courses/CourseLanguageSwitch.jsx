import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'
import { saveLocale } from '../i18n'

export default function CourseLanguageSwitch() {
  const { t, i18n } = useTranslation()
  const [error, setError] = useState(false)
  const locale = i18n.resolvedLanguage || 'ar'

  async function changeLanguage() {
    const next = locale === 'ar' ? 'en' : 'ar'
    saveLocale(next)
    await i18n.changeLanguage(next)
    setError(false)
    try {
      await apiRequest('/api/preferences/locale', { method: 'PUT', body: { locale: next } })
    } catch {
      setError(true)
    }
  }

  return (
    <>
      <button className="language-switch" type="button" onClick={() => void changeLanguage()}
        aria-label={t('switchLanguage')}>
        <span aria-hidden="true">文</span> {locale === 'ar' ? t('english') : t('arabic')}
      </button>
      {error && <span className="sync-error" role="status">{t('syncError')}</span>}
    </>
  )
}
