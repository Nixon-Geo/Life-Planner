import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import { App } from './App'
import { initializeData } from './data/db'
import './styles.css'

const theme = localStorage.getItem('life-planner-theme')
document.documentElement.dataset.theme =
  theme ??
  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

const root = createRoot(document.getElementById('root')!)
initializeData()
  .then(() => {
    root.render(
      <React.StrictMode>
        <App />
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
