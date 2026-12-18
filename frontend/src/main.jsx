import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

import Learning from './learning/Learning.jsx'
const route = location.pathname.match(
  /^\/courses\/(\d+)\/(learn|lessons\/edit)\/?$/,
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {route ? (
      <Learning courseId={route[1]} editing={route[2] !== 'learn'} />
    ) : (
      <App />
    )}
  </StrictMode>,
)
