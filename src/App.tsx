import {
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  LayoutDashboard,
  ListTodo,
  Moon,
  Plus,
  Settings2,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import {
  db,
  examplesVisible,
  removeExamples,
  toggleHabit,
  toggleTask,
  type Habit,
  type PlannerEvent,
  type Task,
} from './data/db'
import { Calendar } from './features/Calendar'
import { Editor, type EditorState } from './features/Editor'
import { Habits } from './features/Habits'
import { Settings, type Theme } from './features/Settings'
import { Tasks } from './features/Tasks'
import { Today } from './features/Today'
import { todayKey } from './lib/dates'

const nav = {
  today: { label: 'Dzisiaj', icon: LayoutDashboard },
  calendar: { label: 'Kalendarz', icon: CalendarDays },
  tasks: { label: 'Zadania', icon: ListTodo },
  habits: { label: 'Nawyki', icon: Sparkles },
  settings: { label: 'Ustawienia', icon: Settings2 },
}
type Page = keyof typeof nav

interface InstallEvent extends Event {
  prompt: () => Promise<unknown>
}

function currentPage(): Page {
  const key = location.hash.slice(1)
  return Object.hasOwn(nav, key) ? (key as Page) : 'today'
}

export function App() {
  const [page, setPage] = useState<Page>(currentPage)
  const [theme, setTheme] = useState<Theme>(
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )
  const [today, setToday] = useState(todayKey)
  const [editor, setEditor] = useState<EditorState>()
  const [message, setMessage] = useState('')
  const [install, setInstall] = useState<InstallEvent>()
  const [offline, setOffline] = useState(!navigator.onLine)
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError: (error) =>
      console.error('Rejestracja service workera', error),
  })
  const data = useLiveQuery(() =>
    db.transaction(
      'r',
      db.tasks,
      db.events,
      db.habits,
      db.habitLogs,
      db.settings,
      async () => {
        const [tasks, events, habits, logs, examples] = await Promise.all([
          db.tasks.toArray(),
          db.events.toArray(),
          db.habits.toArray(),
          db.habitLogs.toArray(),
          examplesVisible(),
        ])
        return { tasks, events, habits, logs, examples }
      },
    ),
  )

  useEffect(() => {
    function handlePage() {
      setPage(currentPage())
      window.scrollTo(0, 0)
    }
    function refreshDay() {
      setToday(todayKey())
    }
    function updateNetwork() {
      setOffline(!navigator.onLine)
    }
    function offerInstall(event: Event) {
      event.preventDefault()
      setInstall(event as InstallEvent)
    }
    function installed() {
      setInstall(undefined)
    }
    const timer = window.setInterval(refreshDay, 30_000)
    window.addEventListener('hashchange', handlePage)
    window.addEventListener('online', updateNetwork)
    window.addEventListener('offline', updateNetwork)
    window.addEventListener('beforeinstallprompt', offerInstall)
    window.addEventListener('appinstalled', installed)
    document.addEventListener('visibilitychange', refreshDay)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', handlePage)
      window.removeEventListener('online', updateNetwork)
      window.removeEventListener('offline', updateNetwork)
      window.removeEventListener('beforeinstallprompt', offerInstall)
      window.removeEventListener('appinstalled', installed)
      document.removeEventListener('visibilitychange', refreshDay)
    }
  }, [])

  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(id)
  }, [message])

  function changeTheme(value: Theme) {
    document.documentElement.dataset.theme = value
    localStorage.setItem('life-planner-theme', value)
    setTheme(value)
  }

  function navigate(target: Page) {
    location.hash = target
  }
  function editTask(entry?: Task) {
    setEditor({ kind: 'task', entry })
  }
  function editEvent(entry?: PlannerEvent, date = today) {
    setEditor({ kind: 'event', entry, date })
  }
  function editHabit(entry?: Habit) {
    setEditor({ kind: 'habit', entry })
  }
  function checkTask(id: string) {
    void toggleTask(id).catch(() =>
      setMessage('Nie udało się zmienić zadania.'),
    )
  }
  function checkHabit(id: string, day: string) {
    void toggleHabit(id, day).catch(() =>
      setMessage('Nie udało się zapisać wykonania nawyku.'),
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="#today" className="brand">
          <span className="brand-icon">
            <CalendarCheck2 size={23} strokeWidth={2.2} />
          </span>
          <span>Life Planner</span>
        </a>
        <div className="sidebar-body">
          <nav className="side-nav" aria-label="Nawigacja główna">
            {(Object.keys(nav) as Page[])
              .filter((key) => key !== 'settings')
              .map((key) => {
                const { icon: Icon, label } = nav[key]
                return (
                  <a
                    href={`#${key}`}
                    aria-current={page === key ? 'page' : undefined}
                    key={key}
                  >
                    <Icon size={19} />
                    <span>{label}</span>
                  </a>
                )
              })}
          </nav>
          <div className="sidebar-bottom">
            <nav className="side-nav" aria-label="Preferencje">
              <a
                href="#settings"
                aria-current={page === 'settings' ? 'page' : undefined}
              >
                <Settings2 size={19} />
                Ustawienia
              </a>
            </nav>
            <div className="local-state">
              <span />
              <div>
                <strong>{offline ? 'Tryb offline' : 'Zapis lokalny'}</strong>
                <small>Dane na tym urządzeniu</small>
              </div>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-label">
            <a href="#today" className="mobile-brand" aria-label="Life Planner">
              <CalendarCheck2 size={21} />
            </a>
            <span>{nav[page].label}</span>
          </div>
          <div className="topbar-actions">
            <button
              className="icon-button theme-toggle"
              aria-label={
                theme === 'light' ? 'Włącz ciemny motyw' : 'Włącz jasny motyw'
              }
              onClick={() => changeTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <button
              className="primary quick-add"
              onClick={() => setEditor({ kind: 'task' })}
            >
              <Plus size={19} />
              <span>Szybkie dodawanie</span>
            </button>
          </div>
        </header>
        <main className="content" id="main">
          {needRefresh && (
            <div className="notice" role="status">
              <span>Nowa wersja jest gotowa.</span>
              <button
                className="secondary small-button"
                disabled={Boolean(editor)}
                onClick={() => void updateServiceWorker(true)}
              >
                Odśwież
              </button>
            </div>
          )}
          {data && (
            <>
              {page === 'today' && (
                <Today
                  today={today}
                  {...data}
                  editTask={editTask}
                  editEvent={editEvent}
                  editHabit={editHabit}
                  checkTask={checkTask}
                  checkHabit={checkHabit}
                  navigate={navigate}
                />
              )}
              {page === 'calendar' && (
                <Calendar
                  today={today}
                  events={data.events}
                  onEdit={editEvent}
                />
              )}
              {page === 'tasks' && (
                <Tasks
                  today={today}
                  tasks={data.tasks}
                  onEdit={editTask}
                  onToggle={checkTask}
                />
              )}
              {page === 'habits' && (
                <Habits
                  today={today}
                  habits={data.habits}
                  logs={data.logs}
                  onEdit={editHabit}
                  onToggle={checkHabit}
                />
              )}
              {page === 'settings' && (
                <Settings
                  theme={theme}
                  setTheme={changeTheme}
                  examples={data.examples}
                  onRemove={() => {
                    void removeExamples()
                      .then(() => setMessage('Usunięto przykłady.'))
                      .catch(() =>
                        setMessage('Nie udało się usunąć przykładów.'),
                      )
                  }}
                  onInstall={
                    install
                      ? () => {
                          void install
                            .prompt()
                            .catch(() =>
                              setMessage(
                                'Użyj menu przeglądarki do instalacji.',
                              ),
                            )
                          setInstall(undefined)
                        }
                      : undefined
                  }
                />
              )}
              {data.examples && page !== 'settings' && (
                <a className="examples-link" href="#settings">
                  <CircleHelp size={15} /> Przykładowe dane · zarządzaj w
                  ustawieniach
                </a>
              )}
            </>
          )}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Nawigacja mobilna">
        {(Object.keys(nav) as Page[]).map((key) => {
          const { icon: Icon, label } = nav[key]
          return (
            <a
              href={`#${key}`}
              aria-current={page === key ? 'page' : undefined}
              key={key}
            >
              <Icon size={19} />
              <span>{label}</span>
            </a>
          )
        })}
      </nav>
      {editor && (
        <Editor
          state={editor}
          today={today}
          onClose={() => setEditor(undefined)}
          onSaved={(text) => {
            setEditor(undefined)
            setMessage(text)
          }}
        />
      )}
      <div className="toast-region" role="status">
        {message && (
          <div className="toast">
            <CheckCircle2 size={18} />
            {message}
          </div>
        )}
      </div>
    </div>
  )
}
