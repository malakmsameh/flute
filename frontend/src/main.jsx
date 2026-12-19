import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { store, persistor } from './store'
import './index.css'
import { fetchCurrentAccount } from './auth/authSlice'
import App from './App.jsx'
import Learning from './learning/Learning.jsx'

const route = location.pathname.match(/^\/courses\/(\d+)\/(learn|lessons\/edit)\/?$/)

document.documentElement.lang = 'ar'
document.documentElement.dir = 'rtl'
try {
  document.documentElement.dataset.theme = localStorage.getItem('wattarTheme') === 'dark' ? 'dark' : 'light'
} catch {
  document.documentElement.dataset.theme = 'light'
}

// Recheck the cookie on pages that display a saved student account.
function restoreAccount() {
  if (['/', '/profile', '/profile/', '/onboarding', '/onboarding/'].includes(location.pathname)) {
    return store.dispatch(fetchCurrentAccount())
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate onBeforeLift={restoreAccount} loading={<p role="status">Loading…</p>} persistor={persistor}>
        {route ? (
          <Learning courseId={route[1]} editing={route[2] !== 'learn'} />
        ) : (
          <App />
        )}
      </PersistGate>
    </Provider>
  </StrictMode>,
)
