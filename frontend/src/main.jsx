import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { store, persistor } from './store'
import './index.css'
import App from './App.jsx'
import Learning from './learning/Learning.jsx'

const route = location.pathname.match(/^\/courses\/(\d+)\/(learn|lessons\/edit)\/?$/)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        {route ? (
          <Learning courseId={route[1]} editing={route[2] !== 'learn'} />
        ) : (
          <App />
        )}
      </PersistGate>
    </Provider>
  </StrictMode>,
)