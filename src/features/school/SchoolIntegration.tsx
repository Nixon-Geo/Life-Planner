import { FileDown } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { CardHeading } from '../../components/ui'
import { db } from '../../data/db'
import {
  schoolKinds,
  type SchoolImport,
  type SchoolKind,
} from '../../data/school'
import { TIME_ZONE, shortDate } from '../../lib/dates'
import { readSchoolFile } from './files'
import { importSchool } from './import'

const kinds = Object.keys(schoolKinds) as SchoolKind[]
const dateTime = new Intl.DateTimeFormat('pl-PL', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: TIME_ZONE,
})

export function SchoolIntegration() {
  const [picked, setPicked] = useState<SchoolImport>()
  const [selected, setSelected] = useState<SchoolKind[]>(kinds)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const last = useLiveQuery(() => db.settings.get('school-last-import'))
  const visible =
    picked?.entries.filter(({ entry }) => selected.includes(entry.kind)) ?? []

  async function prepare(file: File) {
    setPicked(undefined)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      setPicked(await readSchoolFile(file))
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : 'Nie udało się odczytać pliku.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function commit() {
    if (!picked || !visible.length || busy) return
    setBusy(true)
    setError('')
    try {
      const result = await importSchool(picked, selected)
      setPicked(undefined)
      setMessage(
        `Nowe: ${result.added} · Zaktualizowane: ${result.updated} · Bez zmian: ${result.unchanged} · Starsze pominięte: ${result.older}`,
      )
    } catch {
      setError('Import nie został zapisany. Spróbuj ponownie.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      className="card school-integration"
      aria-label="Integracja eduVULCAN"
    >
      <CardHeading icon={<FileDown size={18} />} title="eduVULCAN · Lublin" />
      <p>
        Import lokalny z dozwolonego pliku ICS lub szkolnego pliku Life OS JSON.
        Połączenie na żywo z dziennikiem jest niedostępne.
      </p>
      {last && <p>Ostatni import: {dateTime.format(new Date(last.value))}</p>}
      <fieldset className="school-import-types">
        <legend>Zakres importu</legend>
        {kinds.map((kind) => (
          <label key={kind}>
            <input
              type="checkbox"
              checked={selected.includes(kind)}
              disabled={busy}
              onChange={(event) => {
                const checked = event.target.checked
                setSelected((current) =>
                  checked
                    ? [...current, kind]
                    : current.filter((value) => value !== kind),
                )
              }}
            />
            {schoolKinds[kind]}
            {picked && (
              <small>
                {' '}
                (
                {
                  picked.entries.filter(({ entry }) => entry.kind === kind)
                    .length
                }
                )
              </small>
            )}
          </label>
        ))}
      </fieldset>
      <label className="school-file">
        Wybierz plik ICS lub JSON
        <input
          type="file"
          accept=".ics,.json,text/calendar,application/json"
          disabled={busy}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void prepare(file)
          }}
        />
      </label>
      {picked && (
        <div className="school-import-preview">
          <h3>Podgląd importu</h3>
          <p>
            Wybrano {visible.length} z {picked.entries.length} wpisów. Zastosuj
            plik, aby dodać nowe wpisy i zaktualizować wcześniej zaimportowane.
          </p>
          {visible.length > 0 && (
            <ul>
              {visible.slice(0, 25).map(({ entry }) => (
                <li key={JSON.stringify([entry.kind, entry.id])}>
                  <span>{shortDate(entry.day)}</span>
                  <strong>
                    {'title' in entry ? entry.title : entry.subject}
                  </strong>
                  <small>
                    {schoolKinds[entry.kind]}
                    {'value' in entry ? ` · ${entry.value}` : ''}
                  </small>
                </li>
              ))}
            </ul>
          )}
          {visible.length > 25 && <p>Podgląd pierwszych 25 wpisów.</p>}
          <div className="inline-actions">
            <button
              className="primary"
              disabled={!visible.length || busy}
              onClick={() => void commit()}
            >
              Zastosuj import
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => setPicked(undefined)}
            >
              Anuluj
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <p role="status">{message}</p>
    </section>
  )
}
