import { ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { CategoryBadge, CategoryLabel } from '../components/CategoryVisuals'
import { CardHeading, CheckButton, Empty, HabitRow } from '../components/ui'
import { db, isHabitDue, type Habit, type HabitLog } from '../data/db'
import {
  dateLabel,
  dateRange,
  shiftDay,
  shortDate,
  weekStart,
} from '../lib/dates'

export function Habits({
  today,
  habits,
  logs,
  onEdit,
  onToggle,
}: {
  today: string
  habits: Habit[]
  logs: HabitLog[]
  onEdit: (habit?: Habit) => void
  onToggle: (id: string, day: string) => void
}) {
  const [offset, setOffset] = useState(0)
  const [history, setHistory] = useState(false)
  const daily = habits.filter((habit) => isHabitDue(habit, today))
  const days = dateRange(shiftDay(weekStart(today), offset * 7), 7)
  const weekLogs = useLiveQuery(
    async () =>
      history
        ? db.habitLogs
            .where('day')
            .between(days[0], days[6], true, true)
            .toArray()
        : [],
    [history, days[0]],
  )
  const activity = new Set(
    (history ? (weekLogs ?? []) : logs).map(
      (log) => `${log.habitId}:${log.day}`,
    ),
  )

  return (
    <>
      <div className="page-intro">
        <div>
          <h1>Nawyki</h1>
        </div>
        <button className="primary" onClick={() => onEdit()}>
          <Plus size={18} /> Dodaj nawyk
        </button>
      </div>
      <div className="segments habit-modes" aria-label="Widok nawyków">
        <button aria-pressed={!history} onClick={() => setHistory(false)}>
          Dzisiaj
        </button>
        <button aria-pressed={history} onClick={() => setHistory(true)}>
          Historia i wszystkie nawyki
        </button>
      </div>
      {!history ? (
        <section className="card">
          <CardHeading icon={<Sparkles size={18} />} title="Nawyki na dziś" />
          {daily.length ? (
            daily.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                checked={activity.has(`${habit.id}:${today}`)}
                onEdit={() => onEdit(habit)}
                onToggle={() => onToggle(habit.id, today)}
              />
            ))
          ) : (
            <Empty>Brak nawyków na dziś.</Empty>
          )}
        </section>
      ) : (
        <section className="card">
          <CardHeading icon={<Sparkles size={18} />} title="Historia nawyków" />
          <div className="period-controls habits-controls">
            <button
              className="icon-button"
              aria-label="Poprzedni tydzień"
              onClick={() => setOffset((value) => value - 1)}
            >
              <ChevronLeft size={19} />
            </button>
            <strong>
              {shortDate(days[0])} – {shortDate(days[6])} {days[6].slice(0, 4)}
            </strong>
            <button
              className="icon-button"
              aria-label="Następny tydzień"
              disabled={offset === 0}
              onClick={() => setOffset((value) => value + 1)}
            >
              <ChevronRight size={19} />
            </button>
          </div>
          {habits.length ? (
            <div className="habit-grid">
              <div className="habit-grid-row habit-grid-head">
                <span>Nawyk</span>
                {days.map((day) => (
                  <span
                    key={day}
                    className={day === today ? 'current-day' : ''}
                  >
                    {dateLabel(day, { weekday: 'short' })}
                    <strong>{Number(day.slice(-2))}</strong>
                  </span>
                ))}
              </div>
              {habits.map((habit) => {
                const elapsed = days.filter(
                  (day) => day <= today && isHabitDue(habit, day),
                )
                const count = elapsed.filter((day) =>
                  activity.has(`${habit.id}:${day}`),
                ).length
                return (
                  <div className="habit-grid-row" key={habit.id}>
                    <button
                      className="habit-name"
                      onClick={() => onEdit(habit)}
                      aria-label={`Edytuj nawyk: ${habit.title}`}
                    >
                      <CategoryBadge category={habit.category} iconOnly />
                      <span>
                        <strong>{habit.title}</strong>
                        <small>
                          <CategoryLabel category={habit.category} /> · {count}{' '}
                          z {elapsed.length}
                        </small>
                      </span>
                    </button>
                    {days.map((day) => {
                      const checked = activity.has(`${habit.id}:${day}`)
                      return (
                        <span className="habit-cell" key={day}>
                          {day <= today && isHabitDue(habit, day) ? (
                            <CheckButton
                              checked={checked}
                              title={`${habit.title}, ${shortDate(day)}`}
                              onClick={() => onToggle(habit.id, day)}
                            />
                          ) : (
                            <span
                              aria-label={
                                checked
                                  ? 'Wykonano według poprzedniego harmonogramu'
                                  : 'Poza planem'
                              }
                            >
                              {checked ? '✓' : '·'}
                            </span>
                          )}
                        </span>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          ) : (
            <Empty>Dodaj pierwszy nawyk, aby zacząć śledzić postępy.</Empty>
          )}
        </section>
      )}
    </>
  )
}
