import { ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import {
  CardHeading,
  CheckButton,
  Empty,
  categoryIcons,
} from '../components/ui'
import { isHabitDue, type Habit, type HabitLog } from '../data/db'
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
  const days = dateRange(shiftDay(weekStart(today), offset * 7), 7)
  const activity = new Set(logs.map((log) => `${log.habitId}:${log.day}`))

  return (
    <>
      <div className="page-intro">
        <div>
          <h1>Nawyki</h1>
          <p>Zaznaczaj wykonanie i przeglądaj historię tygodniami.</p>
        </div>
        <button className="primary" onClick={() => onEdit()}>
          <Plus size={18} /> Dodaj nawyk
        </button>
      </div>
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
                <span key={day} className={day === today ? 'current-day' : ''}>
                  {dateLabel(day, { weekday: 'short' })}
                  <strong>{Number(day.slice(-2))}</strong>
                </span>
              ))}
            </div>
            {habits.map((habit) => {
              const Icon = categoryIcons[habit.category]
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
                    <span className={`habit-symbol tone-${habit.category}`}>
                      <Icon size={16} />
                    </span>
                    <span>
                      <strong>{habit.title}</strong>
                      <small>
                        {count} z {elapsed.length} zaplanowanych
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
    </>
  )
}
