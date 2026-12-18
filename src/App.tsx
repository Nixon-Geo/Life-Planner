import {
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  LayoutDashboard,
  Ellipsis,
  GraduationCap,
  NotebookPen,
  TrendingUp,
  ListTodo,
  Moon,
  Plus,
  Settings2,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { defaultCategories, mergeCategories } from './data/categories'
import { CategoriesContext } from './components/CategoryVisuals'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import {
  db,
  examplesVisible,
  removeExamples,
  toggleHabit,
  toggleEvent,
  toggleTask,
  type Habit,
  type PlannerEvent,
  type Task,
  type Note,
  type TimeSlot,
} from './data/db'
import { Calendar } from './features/Calendar'
import { useGoogleBridge } from './features/google/GoogleBridge'
import { Editor, type EditorState } from './features/Editor'
import { Habits } from './features/Habits'
import { Settings, type Theme } from './features/Settings'
import { Tasks } from './features/Tasks'
import { Today } from './features/Today'
import { warsawClock } from './lib/dates'
import { scheduleItems, type ScheduleItem } from './features/calendarLogic'
import { shiftedEnd } from './features/capture'
import { Notes, School, SectionLinks } from './features/Sections'

const nav = {
  today: { label: 'Dzisiaj', icon: LayoutDashboard },
  calendar: { label: 'Kalendarz', icon: CalendarDays },
  school: { label: 'Szkoła', icon: GraduationCap },
  growth: { label: 'Rozwój', icon: TrendingUp },
  more: { label: 'Więcej', icon: Ellipsis },
  tasks: { label: 'Zadania', icon: ListTodo },
  habits: { label: 'Nawyki', icon: Sparkles },
  notes: { label: 'Notatki', icon: NotebookPen },
  settings: { label: 'Ustawienia', icon: Settings2 },
}
type Page = keyof typeof nav
const mainPages = ['today', 'calendar', 'school', 'growth', 'more'] as const
function activeSection(page: Page) {
  if (page === 'habits') return 'growth'
  if (page === 'tasks' || page === 'notes' || page === 'settings') return 'more'
  return page
}

interface InstallEvent extends Event {
  prompt: () => Promise<unknown>
}

function currentPage(): Page {
  const key = location.hash.slice(1)
  return Object.hasOwn(nav, key) ? (key as Page) : 'today'
}

export function App() {
  const google = useGoogleBridge()
  const [page, setPage] = useState<Page>(currentPage)
  const [theme, setTheme] = useState<Theme>(
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )
  const [clock, setClock] = useState(warsawClock)
  const today = clock.day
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
      [
        db.tasks,
        db.events,
        db.habits,
        db.notes,
        db.habitLogs,
        db.settings,
        db.categoryStyles,
      ],
      async () => {
        const [tasks, events, habits, logs, examples, notes, categoryStyles] =
          await Promise.all([
            db.tasks.toArray(),
            db.events.toArray(),
            db.habits.toArray(),
            db.habitLogs.toArray(),
            examplesVisible(),
            db.notes.toArray(),
            db.categoryStyles.toArray(),
          ])
        return {
          tasks,
          events,
          habits,
          logs,
          examples,
          notes,
          categories: mergeCategories(categoryStyles),
          schedule: scheduleItems(events, tasks),
        }
      },
    ),
  )

  useEffect(() => {
    function handlePage() {
      setPage(currentPage())
      window.scrollTo(0, 0)
    }
    function refreshDay() {
      setClock(warsawClock())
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
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', value === 'light' ? '#F5F5F6' : '#101012')
    localStorage.setItem('life-planner-theme', value)
    setTheme(value)
  }

  function navigate(target: Page) {
    location.hash = target
  }
  function editTask(entry?: Task, focusTime = false) {
    setEditor({ kind: 'task', entry, focusTime })
  }
  function editEvent(entry?: PlannerEvent, date = today) {
    setEditor({ kind: 'event', entry, date })
  }
  function addEvent(day: string, slot?: Pick<TimeSlot, 'start' | 'end'>) {
    setEditor({ kind: 'event', date: day, ...slot })
  }
  function editItem(item: ScheduleItem, focusTime = false) {
    if (item.kind === 'event')
      setEditor({ kind: 'event', entry: item.entry, focusTime })
    else editTask(item.entry, focusTime)
  }
  function checkItem(item: ScheduleItem) {
    if (item.kind !== 'event') checkTask(item.entry.id)
    else
      void toggleEvent(item.entry.id).catch(() =>
        setMessage('Nie udało się zmienić wydarzenia.'),
      )
  }
  function editNote(entry?: Note) {
    setEditor({ kind: 'note', entry })
  }
  function moveEvent({
    moveTitle,
    day,
    start,
  }: {
    moveTitle: string
    day: string
    start: string
  }) {
    const name = moveTitle.toLocaleLowerCase('pl')
    const candidates =
      data?.events.filter(
        (event) =>
          !event.allDay &&
          !event.completedOn &&
          event.day === day &&
          event.title.toLocaleLowerCase('pl') === name,
      ) ?? []
    if (candidates.length !== 1)
      throw new Error(
        'Nie znaleziono jednego wydarzenia o tej nazwie. Otwórz je w kalendarzu i zmień godzinę.',
      )
    const entry = candidates[0]
    setEditor({
      kind: 'event',
      entry,
      start,
      end: shiftedEnd(start, entry.start, entry.end),
      focusTime: true,
    })
  }
  function quickAdd() {
    setEditor({ kind: 'task', quick: true })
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
    <CategoriesContext.Provider value={data?.categories ?? defaultCategories}>
      <div className="app-shell">
        <aside className="sidebar">
          <a href="#today" className="brand">
            <span className="brand-icon">
              <CalendarCheck2 size={23} strokeWidth={2.2} />
            </span>
            <span>Life OS</span>
          </a>
          <div className="sidebar-body">
            <nav className="side-nav" aria-label="Nawigacja główna">
              {mainPages.map((key) => {
                const { icon: Icon, label } = nav[key]
                return (
                  <a
                    href={`#${key}`}
                    aria-current={
                      activeSection(page) === key ? 'page' : undefined
                    }
                    key={key}
                  >
                    <Icon size={19} />
                    <span>{label}</span>
                  </a>
                )
              })}
            </nav>
            <div className="sidebar-bottom">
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
              <a href="#today" className="mobile-brand" aria-label="Life OS">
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
                onClick={() =>
                  changeTheme(theme === 'light' ? 'dark' : 'light')
                }
              >
                {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
              </button>
              <button className="primary quick-add" onClick={quickAdd}>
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
                    time={clock.time}
                    {...data}
                    editTask={editTask}
                    editEvent={editEvent}
                    editHabit={editHabit}
                    checkTask={checkTask}
                    editItem={editItem}
                    checkItem={checkItem}
                    checkHabit={checkHabit}
                    navigate={navigate}
                  />
                )}
                {page === 'calendar' && (
                  <Calendar
                    today={today}
                    schedule={data.schedule}
                    onEdit={editItem}
                    onToggle={checkItem}
                    onAdd={addEvent}
                    onTask={(date) => setEditor({ kind: 'task', date })}
                  />
                )}
                {page === 'school' && (
                  <School
                    today={today}
                    items={data.schedule}
                    onEdit={editItem}
                    onToggle={checkItem}
                    onAdd={(activity) => setEditor({ kind: 'event', activity })}
                  />
                )}
                {(page === 'growth' || page === 'more') && (
                  <SectionLinks section={page} />
                )}
                {page === 'notes' && (
                  <Notes notes={data.notes} onEdit={editNote} />
                )}
                {page === 'tasks' && (
                  <Tasks
                    today={today}
                    tasks={data.tasks}
                    onEdit={editTask}
                    onSchedule={(task) =>
                      setEditor({
                        kind: 'task',
                        entry: task,
                        start: task.slot?.start ?? '16:00',
                        focusTime: true,
                      })
                    }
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
          {mainPages.map((key) => {
            const { icon: Icon, label } = nav[key]
            return (
              <a
                href={`#${key}`}
                aria-current={activeSection(page) === key ? 'page' : undefined}
                key={key}
              >
                <Icon size={19} />
                <span>{label}</span>
              </a>
            )
          })}
        </nav>
        <button
          className="primary mobile-add"
          aria-label="Szybkie dodawanie"
          onClick={quickAdd}
        >
          <Plus size={24} />
        </button>
        {editor && (
          <Editor
            key={editor.entry?.id ?? editor.kind}
            state={editor}
            onMove={moveEvent}
            today={today}
            onClose={() => setEditor(undefined)}
            onSaved={(text) => {
              if (editor.kind === 'event') google.syncSoon()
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
    </CategoriesContext.Provider>
  )
}
