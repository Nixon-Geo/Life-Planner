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
import type { CalendarBinding } from '../../data/googleCalendar'
import { GoogleCalendarError } from './api'
import { authorizeCalendar, type GoogleSession } from './auth'
import { bindCalendar, syncCalendar } from './sync'

interface Bridge {
  binding?: CalendarBinding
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
  const [connected, setConnected] = useState(false)
  const [busy, setBusy] = useState(false)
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
    setError(
      issue instanceof Error
        ? issue.message
        : 'Błąd synchronizacji z Google Calendar.',
    )
  }, [])

  const sync = useCallback(async () => {
    const current = session.current
    if (!current || active.current) return
    if (current.expiresAt <= Date.now()) {
      report(new GoogleCalendarError(401))
      return
    }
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
    function resume() {
      if (
        document.visibilityState === 'visible' &&
        navigator.onLine &&
        Date.now() - attempt.current >= 60_000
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
        connected,
        busy,
        message,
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
