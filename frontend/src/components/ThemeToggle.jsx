import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

function readTheme() {
  try {
    return localStorage.getItem('wattarTheme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export default function ThemeToggle() {
  const { t } = useTranslation()
  const [theme, setTheme] = useState(readTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      document.documentElement.dataset.theme = next
      try {
        localStorage.setItem('wattarTheme', next)
      } catch {
        // Keep the selected appearance until this page reloads.
      }
      return next
    })
  }

  return (
    <button
      className="wattar-theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={t('switchTheme')}
      aria-pressed={theme === 'dark'}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
    </button>
  )
}
