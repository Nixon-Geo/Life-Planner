import { Download, Laptop, Moon, Sun, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { downloadArchive } from '../data/archive'
import { CardHeading } from '../components/ui'
import { CategorySettings } from './CategorySettings'
import { GoogleCalendarSettings } from './google/GoogleCalendarSettings'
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
  useEffect(() => {
    if (location.hash === '#settings/google')
      document.getElementById('google-calendar')?.scrollIntoView()
  }, [])
  const [exporting, setExporting] = useState(false)
  const [archiveMessage, setArchiveMessage] = useState('')
  async function exportData() {
    setExporting(true)
    setArchiveMessage('')
    try {
      await downloadArchive(theme)
      setArchiveMessage('Plik przygotowany. Sprawdź pobrane pliki.')
    } catch {
      setArchiveMessage('Nie udało się przygotować archiwum. Spróbuj ponownie.')
    } finally {
      setExporting(false)
    }
  }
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
          <CardHeading icon={<Download size={18} />} title="Archiwum danych" />
          <p>
            Plik zawiera też notatki i dane szkolne. Jest niezaszyfrowany,
            przechowuj go prywatnie. Aplikacja nie obsługuje jeszcze
            przywracania.
          </p>
          <button
            className="secondary"
            disabled={exporting}
            onClick={exportData}
          >
            <Download size={17} />{' '}
            {exporting ? 'Przygotowywanie…' : 'Pobierz dane JSON'}
          </button>
          {archiveMessage && <p role="status">{archiveMessage}</p>}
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
      <GoogleCalendarSettings />
      <SchoolIntegration />
      <CategorySettings />
    </>
  )
}
