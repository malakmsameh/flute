import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { updateLocale } from '../ui/uiSlice'

export default function CourseLanguageSwitch() {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const [error, setError] = useState(false)
  const locale = useSelector((state) => state.ui.locale)

  async function changeLanguage() {
    const next = locale === 'ar' ? 'en' : 'ar'
    await i18n.changeLanguage(next)
    setError(false)
    const result = await dispatch(updateLocale(next))
    if (updateLocale.rejected.match(result)) setError(true)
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
