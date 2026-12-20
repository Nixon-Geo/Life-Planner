import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useGoogleBridge } from './google/GoogleBridge'
import { CardHeading, Empty } from '../components/ui'
import { Timeline } from '../components/Timeline'
import { CategoryCell, useCategories } from '../components/CategoryVisuals'
import { type Category, type TimeSlot } from '../data/db'
import {
  capitalize,
  dateLabel,
  dateRange,
  shiftDay,
  shiftMonth,
  shortDate,
  weekStart,
} from '../lib/dates'
import {
  freeSlots,
  isCancelled,
  scheduleKey,
  type ScheduleItem,
} from './calendarLogic'

const modes = {
  day: 'Dzień',
  week: 'Tydzień',
  month: 'Miesiąc',
  list: 'Lista',
} as const
type Mode = keyof typeof modes

function heading(date: string) {
  return capitalize(
    dateLabel(date, { weekday: 'long', day: 'numeric', month: 'long' }),
  )
}

export function Calendar({
  today,
  schedule,
  onEdit,
  onToggle,
  onAdd,
  onTask,
}: {
  today: string
  schedule: ScheduleItem[]
  onEdit: (item: ScheduleItem, focusTime?: boolean) => void
  onToggle: (item: ScheduleItem) => void
  onAdd: (day: string, slot?: Pick<TimeSlot, 'start' | 'end'>) => void
  onTask: (day: string) => void
}) {
  const categories = useCategories()
  const google = useGoogleBridge()
  const [day, setDay] = useState(today)
  const [mode, setMode] = useState<Mode>('day')
  const [category, setCategory] = useState<Category | ''>('')
  const [showFree, setShowFree] = useState(false)
  const first = `${day.slice(0, 7)}-01`
  const days =
    mode === 'month'
      ? dateRange(weekStart(first), 42)
      : dateRange(weekStart(day), 7)
  const allByDay = useMemo(() => {
    const groups = new Map<string, ScheduleItem[]>()
    for (const item of schedule) {
      const entries = groups.get(item.day) ?? []
      entries.push(item)
      groups.set(item.day, entries)
    }
    return groups
  }, [schedule])
  const visible = (date: string) =>
    (allByDay.get(date) ?? []).filter(
      (item) => !category || item.category === category,
    )
  const until = shiftDay(day, 29)
  const gaps = showFree ? freeSlots(allByDay.get(day) ?? []) : []
  const displayed =
    mode === 'list'
      ? [...allByDay.keys()].filter(
          (date) => date >= day && date <= until && visible(date).length,
        )
      : [day]
  const period =
    mode === 'month'
      ? capitalize(dateLabel(day, { month: 'long', year: 'numeric' }))
      : mode === 'week'
        ? `${shortDate(days[0])} – ${shortDate(days[6])}`
        : mode === 'list'
          ? `${shortDate(day)} – ${shortDate(until)}`
          : heading(day)

  function move(direction: number) {
    setDay(
      mode === 'month'
        ? shiftMonth(day, direction)
        : shiftDay(
            day,
            direction * (mode === 'week' ? 7 : mode === 'list' ? 30 : 1),
          ),
    )
  }

  return (
    <>
      <div className="page-intro compact-intro">
        <h1>Kalendarz</h1>
        <div className="inline-actions">
          <button className="secondary" onClick={() => onTask(day)}>
            <Plus size={17} /> Zadanie
          </button>
          <button className="primary" onClick={() => onAdd(day)}>
            <Plus size={17} /> Wydarzenie
          </button>
        </div>
      </div>
      <div className="calendar-sync-bar">
        {google.connected ? (
          <button
            className="secondary small-button"
            disabled={google.busy}
            onClick={() => void google.sync()}
          >
            Synchronizuj z Google
          </button>
        ) : (
          <a className="school-link" href="#settings/google">
            {google.binding
              ? 'Wznów sesję Google Calendar'
              : 'Połącz Google Calendar'}
          </a>
        )}
        {google.conflicts.length > 0 && (
          <a className="school-link" href="#settings/google">
            Rozwiąż konflikty
          </a>
        )}
        {google.busy ? (
          <span role="status">Synchronizowanie…</span>
        ) : google.error ? (
          <span role="alert">{google.error}</span>
        ) : (
          google.message && <span role="status">{google.message}</span>
        )}
      </div>
      <section className="card calendar-card">
        <div className="calendar-toolbar">
          <div className="period-controls">
            <button
              className="icon-button"
              aria-label="Poprzedni okres"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={19} />
            </button>
            <h2>{period}</h2>
            <button
              className="icon-button"
              aria-label="Następny okres"
              onClick={() => move(1)}
            >
              <ChevronRight size={19} />
            </button>
            <button
              className="secondary small-button"
              onClick={() => setDay(today)}
            >
              Dzisiaj
            </button>
          </div>
          <div className="calendar-filters">
            <div className="segments" aria-label="Widok kalendarza">
              {Object.entries(modes).map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={mode === key}
                  onClick={() => setMode(key as Mode)}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              type="date"
              className="calendar-jump"
              aria-label="Przejdź do daty"
              value={day}
              min="0001-01-01"
              max="9999-12-31"
              onChange={(event) => {
                if (event.target.value && event.target.validity.valid)
                  setDay(event.target.value)
              }}
            />
            <select
              aria-label="Filtr kategorii"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as Category | '')
              }
            >
              <option value="">Kategorie</option>
              {categories.map(({ id: key, label }) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {(mode === 'week' || mode === 'month') && (
          <>
            <div className="weekdays">
              {days.slice(0, 7).map((date) => (
                <span key={date}>
                  {capitalize(dateLabel(date, { weekday: 'short' }))}
                </span>
              ))}
            </div>
            <div className={`calendar-grid calendar-${mode}`}>
              {days.map((date) => {
                const entries = visible(date)
                const limit = mode === 'week' ? 4 : 2
                return (
                  <button
                    key={date}
                    className={`calendar-cell ${mode === 'month' && date.slice(0, 7) !== day.slice(0, 7) ? 'outside-month' : ''}`}
                    aria-pressed={day === date}
                    aria-current={date === today ? 'date' : undefined}
                    aria-label={`${heading(date)}, wpisy: ${entries.length}`}
                    onClick={() => setDay(date)}
                  >
                    <span className="cell-number">
                      {Number(date.slice(-2))}
                    </span>
                    <span className="cell-events">
                      {entries.slice(0, limit).map((item) => (
                        <CategoryCell
                          key={scheduleKey(item)}
                          category={item.category}
                          title={
                            isCancelled(item)
                              ? `Odwołane: ${item.title}`
                              : item.title
                          }
                        />
                      ))}
                      {entries.length > limit && (
                        <small>+{entries.length - limit}</small>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </>
        )}
        <div className="calendar-agenda">
          {!displayed.length && <Empty>Brak wpisów w tym okresie.</Empty>}
          {displayed.map((date) => {
            const entries = visible(date)
            return (
              <section className="agenda-day" key={date}>
                <CardHeading
                  icon={<CalendarDays size={17} />}
                  title={heading(date)}
                />
                {entries.length ? (
                  <Timeline
                    items={entries}
                    dayItems={allByDay.get(date)}
                    onEdit={onEdit}
                    onToggle={onToggle}
                  />
                ) : (
                  <Empty>Brak wpisów w tym dniu.</Empty>
                )}
              </section>
            )
          })}
          {mode !== 'list' && (
            <div className="schedule-tools">
              <button className="card-add" onClick={() => onAdd(day)}>
                <Plus size={16} /> Dodaj wydarzenie w tym dniu
              </button>
              <button
                className="card-add"
                aria-expanded={showFree}
                onClick={() => setShowFree((value) => !value)}
              >
                Wolne godziny
              </button>
              {showFree && (
                <div className="free-slots">
                  {gaps.map((slot) => (
                    <button
                      key={slot.start}
                      className="secondary small-button"
                      onClick={() => onAdd(day, slot)}
                    >
                      {slot.start}–{slot.end}
                    </button>
                  ))}
                  {!gaps.length && <span>Brak wolnych przedziałów.</span>}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
