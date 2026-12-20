import { CalendarSync, Copy, Link2, Unlink2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { CardHeading } from '../../components/ui'
import { db } from '../../data/db'
import type { CalendarFields, CalendarLink } from '../../data/googleCalendar'
import { loadGoogleIdentity, validClientId } from './auth'
import { useGoogleBridge } from './GoogleBridge'
import { calendarFields, resolveCalendarConflict } from './sync'

const dateTime = new Intl.DateTimeFormat('pl-PL', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Warsaw',
})

function validCalendarId(value: string) {
  return /^[a-z0-9._-]+@group\.calendar\.google\.com$/i.test(value)
}

export function GoogleCalendarSettings() {
  const google = useGoogleBridge()
  const [copyStatus, setCopyStatus] = useState('')
  const [client, setClient] = useState('')
  const [calendar, setCalendar] = useState('')
  const [attach, setAttach] = useState(false)
  const [ready, setReady] = useState(Boolean(window.google?.accounts.oauth2))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const clientId = google.binding?.clientId ?? client.trim()
  const calendarId =
    google.binding?.calendarId ?? (attach ? calendar.trim() : '')
  const conflicts = useLiveQuery(async () => {
    const changed = google.conflicts
    if (!changed.length) return []
    const events = await db.events.bulkGet(changed.map((link) => link.localId))
    return changed.map((link, index) => ({
      link,
      revision: events[index]?.updatedAt,
      title: events[index]?.title ?? link.baseline.title,
      local: events[index] && calendarFields(events[index]),
    }))
  }, [google.conflicts])

  async function copySetup() {
    try {
      await navigator.clipboard.writeText(`LifeOS ${clientId} ${calendarId}`)
      setCopyStatus('Skopiowano oba identyfikatory.')
    } catch {
      setCopyStatus('Brak dostępu do schowka. Skopiuj identyfikatory ręcznie.')
    }
  }

  function changeClient(value: string) {
    setError('')
    if (/^LifeOS\s/i.test(value.trim())) {
      const [, id, target, extra] = value.trim().split(/\s+/)
      setAttach(true)
      if (
        !id ||
        !validClientId(id) ||
        !target ||
        !validCalendarId(target) ||
        extra
      ) {
        setCalendar('')
        setError(
          'Niepełna konfiguracja. Skopiuj oba identyfikatory z pierwszego urządzenia.',
        )
        return
      }
      setClient(id)
      setCalendar(target)
      return
    }
    setClient(value)
  }

  async function prepare() {
    setLoading(true)
    setError('')
    try {
      await loadGoogleIdentity()
      setReady(true)
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : 'Nie udało się przygotować logowania.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function resolve(
    link: CalendarLink,
    revision: string | undefined,
    side: 'local' | 'google',
  ) {
    setError('')
    try {
      await resolveCalendarConflict(link, revision, side)
      await google.sync()
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : 'Nie udało się rozwiązać konfliktu.',
      )
    }
  }

  const busy = google.busy || loading
  const invalid =
    !validClientId(clientId) || (attach && !validCalendarId(calendarId))
  return (
    <section
      id="google-calendar"
      className="card school-integration"
      aria-label="Google Calendar"
    >
      <CardHeading icon={<CalendarSync size={18} />} title="Google Calendar" />
      <p>
        Połącz prywatny kalendarz LifeOS. Istniejące prywatne wpisy zostają na
        urządzeniu, dopóki nie wybierzesz synchronizacji danego wydarzenia.
      </p>
      {google.binding && (
        <div className="google-binding">
          <p>
            {google.connected
              ? 'Sesja Google aktywna'
              : 'Sesja Google nieaktywna'}
          </p>
          <details>
            <summary>Połącz drugie urządzenie</summary>
            <p>
              Wklej skopiowany tekst w pole klienta OAuth na swoim drugim
              urządzeniu i zaloguj się na to samo konto. Zachowaj te dane dla
              siebie.
            </p>
            <p>
              ID klienta <code>{clientId}</code>
            </p>
            <p>
              ID kalendarza <code>{calendarId}</code>
            </p>
            <button
              type="button"
              className="secondary small-button"
              onClick={copySetup}
            >
              <Copy size={15} /> Kopiuj konfigurację
            </button>
            {copyStatus && <p role="status">{copyStatus}</p>}
          </details>
          {google.binding.lastSync && (
            <p>
              Ostatnia synchronizacja:{' '}
              {dateTime.format(new Date(google.binding.lastSync))}
            </p>
          )}
        </div>
      )}
      {!google.binding && (
        <div className="google-fields">
          <label>
            Identyfikator klienta OAuth Google
            <input
              value={client}
              onChange={(event) => changeClient(event.target.value)}
              disabled={busy}
              placeholder="…apps.googleusercontent.com"
            />
          </label>
          <p>
            Na kolejnym urządzeniu wklej powyżej konfigurację skopiowaną z
            LifeOS. Możesz też wpisać oba identyfikatory osobno.
          </p>
          {client && !validClientId(clientId) && (
            <p className="form-error">
              Wklej pełny identyfikator kończący się na
              .apps.googleusercontent.com.
            </p>
          )}
          <label className="google-checkbox">
            <input
              type="checkbox"
              checked={attach}
              onChange={(event) => setAttach(event.target.checked)}
              disabled={busy}
            />{' '}
            Użyj utworzonego wcześniej kalendarza LifeOS
          </label>
          {attach && (
            <label>
              ID istniejącego kalendarza LifeOS
              <input
                value={calendar}
                onChange={(event) => setCalendar(event.target.value)}
                disabled={busy}
                placeholder="…@group.calendar.google.com"
              />
            </label>
          )}
          {attach && calendar && !validCalendarId(calendarId) && (
            <p className="form-error">
              Podaj ID kalendarza kończące się na @group.calendar.google.com.
            </p>
          )}
          {!attach && clientId && (
            <p>Po połączeniu powstanie nowy kalendarz LifeOS.</p>
          )}
        </div>
      )}
      <div className="inline-actions google-actions">
        {google.connected ? (
          <>
            <button
              className="primary"
              disabled={busy}
              onClick={() => void google.sync()}
            >
              <CalendarSync size={17} /> Synchronizuj
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={google.disconnect}
            >
              <Unlink2 size={17} /> Rozłącz sesję
            </button>
          </>
        ) : !ready ? (
          <button
            className="secondary"
            disabled={busy || invalid}
            onClick={() => void prepare()}
          >
            <Link2 size={17} /> Przygotuj logowanie Google
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy || invalid}
            onClick={() => void google.connect(clientId, calendarId)}
          >
            <Link2 size={17} />{' '}
            {google.binding || attach
              ? 'Połącz konto Google'
              : 'Połącz i utwórz kalendarz LifeOS'}
          </button>
        )}
        <a
          className="school-link"
          href="https://github.com/Nixon-Geo/Life-Planner/blob/main/README.md#połączenie-z-google-calendar"
          target="_blank"
          rel="noreferrer"
        >
          Instrukcja połączenia
        </a>
      </div>
      {busy && <p role="status">Trwa łączenie lub synchronizacja…</p>}
      {(error || google.error) && (
        <p role="alert" className="form-error">
          {error || google.error}
        </p>
      )}
      {google.message && <p role="status">{google.message}</p>}
      {Boolean(conflicts?.length) && (
        <div className="school-import-preview">
          <h3>Konflikty zmian</h3>
          <p>
            Sprawdź wersje przed wyborem. Po decyzji aplikacja zastosuje wybraną
            wersję.
          </p>
          {conflicts?.map(({ link, revision, title, local }) => {
            const remote = link.conflict
            return (
              <div key={link.localId} className="google-conflict">
                <strong>{title}</strong>
                {remote?.kind === 'unsupported' ? (
                  <p>
                    W Google zmieniono typ wpisu. Przywróć pojedyncze wydarzenie
                    jednodniowe w Google, żeby wznowić synchronizację.
                  </p>
                ) : (
                  <>
                    <ConflictVersion label="LifeOS" fields={local} />
                    <ConflictVersion
                      label="Google"
                      fields={
                        remote?.kind === 'event' ? remote.fields : undefined
                      }
                    />
                    <div className="inline-actions">
                      <button
                        className="secondary small-button"
                        disabled={busy}
                        onClick={() => void resolve(link, revision, 'local')}
                      >
                        Zachowaj wersję LifeOS
                      </button>
                      <button
                        className="secondary small-button"
                        disabled={busy}
                        onClick={() => void resolve(link, revision, 'google')}
                      >
                        Zastosuj wersję Google
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

function ConflictVersion({
  label,
  fields,
}: {
  label: string
  fields?: CalendarFields
}) {
  return (
    <div className="google-conflict-version">
      <p>
        {label}:{' '}
        {fields
          ? `${fields.title} · ${fields.day} · ${fields.allDay ? 'cały dzień' : `${fields.start}–${fields.end}`}`
          : 'wydarzenie usunięto'}
      </p>
      {fields?.notes && (
        <details>
          <summary>Notatka w wersji {label}</summary>
          <p>{fields.notes}</p>
        </details>
      )}
    </div>
  )
}
