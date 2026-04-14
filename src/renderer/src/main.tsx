import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
import './index.css'

/**
 * Applica il tema PRIMA del render React per evitare flash of unstyled content.
 * Legge direttamente da localStorage senza dipendere dallo store Zustand.
 */
;(function applyInitialTheme() {
  try {
    const raw = localStorage.getItem('craftbook-theme')
    if (raw) {
      const parsed = JSON.parse(raw)
      const mode: string = parsed?.state?.mode ?? 'dark'

      const resolved =
        mode === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : mode === 'light'
          ? 'light'
          : 'dark'

      document.documentElement.classList.add(resolved)
    } else {
      // Nessuna preferenza salvata → dark di default
      document.documentElement.classList.add('dark')
    }
  } catch {
    document.documentElement.classList.add('dark')
  }
})()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)