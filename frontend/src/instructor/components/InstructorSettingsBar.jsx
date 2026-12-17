import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import InstructorHeaderTools from './InstructorHeaderTools'

export function InstructorSettingsBar() {
  const { t } = useTranslation()
  const [mode, setMode] = useState(() => {
    try { return localStorage.getItem('wattar.mode') || 'advanced' } catch { return 'advanced' }
  })
  function updateMode(event) {
    const next = event.target.value
    setMode(next)
    try { localStorage.setItem('wattar.mode', next) } catch { /* Keep the selection in this view. */ }
  }
  return <div className="instructor-settings">
    <label htmlFor="learning-mode">{t('learningMode')}<select id="learning-mode" value={mode} onChange={updateMode}><option value="kids">{t('kidsMode')}</option><option value="teen">{t('teenMode')}</option><option value="advanced">{t('advancedMode')}</option></select></label>
    <InstructorHeaderTools languageOnly />
  </div>
}

export function InstructorThemeToggle() {
  const { t } = useTranslation()
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('wattarTheme') === 'dark' } catch { return false }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  function toggleTheme() {
    const next = !dark
    setDark(next)
    document.documentElement.dataset.theme = next ? 'dark' : 'light'
    try { localStorage.setItem('wattarTheme', next ? 'dark' : 'light') } catch { /* Theme remains active until reload. */ }
  }
  return <button className="workspace-theme-toggle" type="button" onClick={toggleTheme} aria-label={t('switchTheme')} aria-pressed={dark}>{dark ? '☀' : '☾'}</button>
}
