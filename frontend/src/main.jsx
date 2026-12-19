import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider, useDispatch, useSelector } from 'react-redux'
import { useEffect } from 'react'
import { store } from './store'
import './index.css'
import { initializeApplication, setLearningMode } from './ui/uiSlice'
import i18n from './i18n'
import App from './App.jsx'
import Learning from './learning/Learning.jsx'
import './design/wattar-polish.css'

export function AppBootstrap() {
  const dispatch = useDispatch()
  const initialized = useSelector((state) => state.ui.initialized)
  const locale = useSelector((state) => state.ui.locale)
  const accountType = useSelector((state) => state.auth.accountType)
  const accountAge = useSelector((state) => state.auth.account?.age)
  const learningRoute = location.pathname.match(/^\/courses\/(\d+)\/(learn|lessons\/edit)\/?$/)
  const numericAge = accountAge == null ? Number.NaN : Number(accountAge)
  const ageMode = accountType === 'student'
    ? Number.isFinite(numericAge) && numericAge >= 5
      ? numericAge <= 12 ? 'kids' : numericAge <= 18 ? 'teen' : 'advanced'
      : 'advanced'
    : null

  useEffect(() => {
    void dispatch(initializeApplication())
  }, [dispatch])

  useEffect(() => {
    void i18n.changeLanguage(locale)
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  useEffect(() => {
    if (ageMode) dispatch(setLearningMode(ageMode))
  }, [ageMode, dispatch])

  if (!initialized) return <p role="status">{i18n.t('commonLoading')}</p>
  return learningRoute ? <Learning /> : <App />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <AppBootstrap />
    </Provider>
  </StrictMode>,
)
