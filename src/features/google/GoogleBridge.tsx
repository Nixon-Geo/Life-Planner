import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../data/db'
import type { CalendarBinding, CalendarLink } from '../../data/googleCalendar'
import { GoogleCalendarError } from './api'
import { authorizeCalendar, type GoogleSession } from './auth'
import { bindCalendar, syncCalendar } from './sync'

interface Bridge {
  binding?: CalendarBinding
  conflicts: CalendarLink[]
  connected: boolean
  busy: boolean
  message: string
  error: string
  connect: (clientId: string, calendarId: string) => Promise<void>
  disconnect: () => void
  sync: () => Promise<void>
  syncSoon: () => void
}

const Context = createContext<Bridge | undefined>(undefined)

export function useGoogleBridge() {
  const value = useContext(Context)
  if (!value) throw new Error('Brak kontekstu Google Calendar.')
  return value
}

export function GoogleBridge({ children }: { children: ReactNode }) {
  const binding = useLiveQuery(() => db.googleBindings.get('google-calendar'))
  const [busy, setBusy] = useState(false)
  const conflicts = useLiveQuery(async () => {
    if (!binding) return []
    return db.googleLinks
      .where('calendarId')
      .equals(binding.calendarId)
      .filter((link) => Boolean(link.conflict))
      .toArray()
  }, [binding?.calendarId])
  const [connected, setConnected] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const session = useRef<GoogleSession | undefined>(undefined)
  const active = useRef(false)
  const attempt = useRef(0)
  const timer = useRef<number | undefined>(undefined)

  const report = useCallback((issue: unknown) => {
    if (issue instanceof GoogleCalendarError && issue.status === 401) {
      session.current = undefined
      setConnected(false)
    }
    setMessage('')
    setError(
      issue instanceof Error
        ? issue.message
        : 'Błąd synchronizacji z Google Calendar.',
    )
  }, [])

  useEffect(() => {
    const current = session.current
    if (!connected || !current) return
    const timeout = window.setTimeout(
      () => {
        if (session.current === current) report(new GoogleCalendarError(401))
      },
      Math.max(0, current.expiresAt - Date.now()),
    )
    return () => window.clearTimeout(timeout)
  }, [connected, report])

  const sync = useCallback(async () => {
    const current = session.current
    if (!current || active.current) return
    if (current.expiresAt <= Date.now()) {
      report(new GoogleCalendarError(401))
      return
    }
    if (!navigator.onLine) {
      report(new Error('Brak sieci. Synchronizacja wznowi się po połączeniu.'))
      return
    }
    window.clearTimeout(timer.current)
    active.current = true
    attempt.current = Date.now()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await syncCalendar(current)
      setMessage(
        result.unsupported
          ? `Zsynchronizowano. Pominięte wydarzenia nieobsługiwane przez LifeOS: ${result.unsupported}.`
          : 'Kalendarz zsynchronizowany.',
      )
    } catch (issue) {
      report(issue)
    } finally {
      setBusy(false)
      active.current = false
    }
  }, [report])

  async function connect(clientId: string, calendarId: string) {
    if (active.current) return
    active.current = true
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const authorized = await authorizeCalendar(clientId)
      await bindCalendar(authorized, clientId, calendarId)
      session.current = authorized
      setConnected(true)
    } catch (issue) {
      report(issue)
      return
    } finally {
      setBusy(false)
      active.current = false
    }
    await sync()
  }

  function disconnect() {
    if (active.current) return
    session.current = undefined
    window.clearTimeout(timer.current)
    setConnected(false)
    setError('')
    setMessage('Rozłączono sesję Google. Wpisy pozostają w kalendarzu LifeOS.')
  }

  function syncSoon() {
    if (!session.current) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (active.current) syncSoon()
      else void sync()
    }, 1700)
  }

  useEffect(() => {
    function resume(event: Event) {
      if (
        document.visibilityState === 'visible' &&
        navigator.onLine &&
        (event.type === 'online' || Date.now() - attempt.current >= 60_000)
      ) {
        void sync()
      }
    }
    window.addEventListener('focus', resume)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.removeEventListener('focus', resume)
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
      window.clearTimeout(timer.current)
    }
  }, [sync])

  return (
    <Context.Provider
      value={{
        binding,
        conflicts: conflicts ?? [],
        connected,
        busy,
        message:
          !busy && !error && conflicts?.length
            ? `Konflikty do rozstrzygnięcia: ${conflicts.length}.`
            : message,
        error,
        connect,
        disconnect,
        sync,
        syncSoon,
      }}
    >
      {children}
    </Context.Provider>
  )
}
