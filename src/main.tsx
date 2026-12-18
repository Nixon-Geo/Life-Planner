import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import { App } from './App'
import { GoogleBridge } from './features/google/GoogleBridge'
import { initializeData } from './data/db'
import './styles.css'

const theme = localStorage.getItem('life-planner-theme')
document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark'
document
  .querySelector('meta[name="theme-color"]')
  ?.setAttribute('content', theme === 'light' ? '#F5F5F6' : '#101012')

const root = createRoot(document.getElementById('root')!)
initializeData()
  .then(() => {
    root.render(
      <React.StrictMode>
        <GoogleBridge>
          <App />
        </GoogleBridge>
      </React.StrictMode>,
    )
  })
  .catch((error) => {
    console.error(error)
    root.render(
      <main className="startup-error">
        <h1>Baza danych jest niedostępna</h1>
        <p>
          Sprawdź, czy przeglądarka pozwala tej witrynie zapisywać dane, i
          odśwież stronę.
        </p>
      </main>,
    )
  })
