import { Cloud, Download, Laptop, Moon, Sun, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { CardHeading } from '../components/ui'
import { CategorySettings } from './CategorySettings'
import { SchoolIntegration } from './school/SchoolIntegration'

export type Theme = 'light' | 'dark'

export function Settings({
  theme,
  setTheme,
  examples,
  onRemove,
  onInstall,
}: {
  theme: Theme
  setTheme: (theme: Theme) => void
  examples: boolean
  onRemove: () => void
  onInstall?: () => void
}) {
  const [confirm, setConfirm] = useState(false)
  return (
    <>
      <div className="page-intro">
        <div>
          <h1>Ustawienia</h1>
          <p>Dostosuj wygląd i zarządzaj aplikacją.</p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="card">
          <CardHeading icon={<Laptop size={18} />} title="Wygląd" />
          <div className="segments">
            <button
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
            >
              <Sun size={16} /> Jasny
            </button>
            <button
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              <Moon size={16} /> Ciemny
            </button>
          </div>
        </section>
        <section className="card">
          <CardHeading icon={<Download size={18} />} title="Instalacja" />
          {onInstall ? (
            <button className="secondary" onClick={onInstall}>
              <Download size={17} /> Zainstaluj Life OS
            </button>
          ) : (
            <p>
              W obsługiwanej przeglądarce wybierz w menu „Zainstaluj aplikację”
              lub „Dodaj do ekranu głównego”.
            </p>
          )}
        </section>
        <section className="card">
          <CardHeading icon={<Cloud size={18} />} title="Integracje Google" />
          <p>
            Integracje z Kalendarzem Google i Dyskiem Google są planowane. W tej
            wersji wpisy są zapisywane w tej przeglądarce.
          </p>
        </section>
        {examples && (
          <section className="card">
            <CardHeading icon={<Trash2 size={18} />} title="Przykładowe dane" />
            <p>
              Pierwsze uruchomienie zawiera fikcyjne wpisy. Usunięcie obejmie
              również edytowane przykłady.
            </p>
            {confirm ? (
              <div className="settings-actions">
                <button className="secondary" onClick={() => setConfirm(false)}>
                  Anuluj
                </button>
                <button className="danger" onClick={onRemove}>
                  Potwierdź usunięcie
                </button>
              </div>
            ) : (
              <button className="secondary" onClick={() => setConfirm(true)}>
                Usuń przykłady
              </button>
            )}
          </section>
        )}
      </div>
      <div className="integration-heading">
        <h2>Integracje</h2>
      </div>
      <SchoolIntegration />
      <CategorySettings />
    </>
  )
}
