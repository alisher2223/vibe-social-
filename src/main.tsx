import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
import './vibe-theme.css'
import './vibe-platform.css'
import './vibe-2027.css'

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    // sw.js lives in /public, so register it from the deployed app base path.
    const base = import.meta.env.BASE_URL
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base })
      .catch(error => console.error('VIBE service worker registration failed:', error))
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
)
