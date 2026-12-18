import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { CardHeading, Empty, EventRow } from '../components/ui'
import type { PlannerEvent } from '../data/db'
import {
  capitalize,
  dateLabel,
  dateRange,
  shiftDay,
  shiftMonth,
  shortDate,
  weekStart,
} from '../lib/dates'
import { eventOrder, hasConflict } from './calendarLogic'

const modes = { month: 'Miesiąc', week: 'Tydzień', day: 'Dzień' } as const
type Mode = keyof typeof modes

export function Calendar({
  today,
  events,
  onEdit,
}: {
  today: string
  events: PlannerEvent[]
  onEdit: (event: PlannerEvent | undefined, day: string) => void
}) {
  const [day, setDay] = useState(today)
  const [mode, setMode] = useState<Mode>('month')
  const first = `${day.slice(0, 7)}-01`
  const days =
    mode === 'month'
      ? dateRange(weekStart(first), 42)
      : dateRange(weekStart(day), 7)
  const grouped = new Map<string, PlannerEvent[]>()
  for (const event of [...events].sort(eventOrder)) {
    const entries = grouped.get(event.day) ?? []
    entries.push(event)
    grouped.set(event.day, entries)
  }
  const selected = grouped.get(day) ?? []
  const period =
    mode === 'month'
      ? capitalize(dateLabel(day, { month: 'long', year: 'numeric' }))
      : mode === 'week'
        ? `${shortDate(days[0])} – ${shortDate(days[6])} ${days[6].slice(0, 4)}`
        : capitalize(
            dateLabel(day, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }),
          )

  function move(direction: number) {
    setDay(
      mode === 'month'
        ? shiftMonth(day, direction)
        : shiftDay(day, direction * (mode === 'week' ? 7 : 1)),
    )
  }

  return (
    <>
      <div className="page-intro">
        <div>
          <h1>Kalendarz</h1>
          <p>Zaplanuj wydarzenia i bloki czasu.</p>
        </div>
        <button className="primary" onClick={() => onEdit(undefined, day)}>
          <Plus size={18} /> Dodaj wydarzenie
        </button>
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
        </div>
        {mode !== 'day' && (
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
                const entries = grouped.get(date) ?? []
                return (
                  <button
                    key={date}
                    className={`calendar-cell ${mode === 'month' && date.slice(0, 7) !== day.slice(0, 7) ? 'outside-month' : ''}`}
                    aria-pressed={day === date}
                    aria-current={date === today ? 'date' : undefined}
                    aria-label={`${dateLabel(date, { day: 'numeric', month: 'long', year: 'numeric' })}, wydarzenia: ${entries.length}`}
                    onClick={() => setDay(date)}
                  >
                    <span className="cell-number">
                      {Number(date.slice(-2))}
                    </span>
                    <span className="cell-events">
                      {entries
                        .slice(0, mode === 'week' ? 6 : 2)
                        .map((event) => (
                          <span
                            className={`cell-event tone-${event.category}`}
                            key={event.id}
                          >
                            {event.title}
                          </span>
                        ))}
                      {entries.length > (mode === 'week' ? 6 : 2) && (
                        <small>
                          +{entries.length - (mode === 'week' ? 6 : 2)}
                        </small>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </>
        )}
        <div className="calendar-agenda">
          <CardHeading
            icon={<CalendarDays size={18} />}
            title={capitalize(
              dateLabel(day, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }),
            )}
          />
          {selected.length ? (
            selected.map((event) => (
              <EventRow
                key={event.id}
                event={event}
                onEdit={() => onEdit(event, day)}
                conflict={hasConflict(event, selected)}
              />
            ))
          ) : (
            <Empty>Brak wydarzeń w tym dniu.</Empty>
          )}
          <button className="card-add" onClick={() => onEdit(undefined, day)}>
            <Plus size={16} /> Dodaj wydarzenie w tym dniu
          </button>
        </div>
      </section>
    </>
  )
}
