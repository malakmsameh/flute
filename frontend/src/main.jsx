import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider, useDispatch, useSelector } from 'react-redux'
import { useEffect } from 'react'
import { store } from './store'
import './index.css'
import { initializeApplication } from './ui/uiSlice'
import i18n from './i18n'
import App from './App.jsx'
import Learning from './learning/Learning.jsx'

export function AppBootstrap() {
  const dispatch = useDispatch()
  const initialized = useSelector((state) => state.ui.initialized)
  const locale = useSelector((state) => state.ui.locale)
  const learningRoute = location.pathname.match(/^\/courses\/(\d+)\/(learn|lessons\/edit)\/?$/)

  useEffect(() => {
    void dispatch(initializeApplication())
  }, [dispatch])

  useEffect(() => {
    void i18n.changeLanguage(locale)
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  if (!initialized) return <p role="status">Loading…</p>
  return learningRoute ? <Learning /> : <App />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <AppBootstrap />
    </Provider>
  </StrictMode>,
)
