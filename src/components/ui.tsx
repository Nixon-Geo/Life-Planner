import {
  ArrowUpRight,
  BookOpen,
  Check,
  Dumbbell,
  Droplets,
  Flag,
  GraduationCap,
  ListChecks,
  Sparkles,
} from 'lucide-react'
import type { ReactNode } from 'react'
import {
  categories,
  priorities,
  type Category,
  type Habit,
  type PlannerEvent,
  type Task,
} from '../data/db'
import { shortDate } from '../lib/dates'

export const categoryIcons = {
  school: GraduationCap,
  study: BookOpen,
  personal: Droplets,
  sport: Dumbbell,
  project: Flag,
}

export function Chip({ category }: { category: Category }) {
  return <span className={`chip tone-${category}`}>{categories[category]}</span>
}

export function CardHeading({
  icon,
  title,
  action,
}: {
  icon: ReactNode
  title: string
  action?: ReactNode
}) {
  return (
    <div className="card-heading">
      <h2>
        <span className="heading-icon">{icon}</span>
        {title}
      </h2>
      {action}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>
}

export function TextLink({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button type="button" className="text-link" onClick={onClick}>
      {children}
      <ArrowUpRight size={14} />
    </button>
  )
}

export function CheckButton({
  checked,
  title,
  onClick,
}: {
  checked: boolean
  title: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={title}
      className={`check-button ${checked ? 'checked' : ''}`}
      onClick={onClick}
    >
      {checked && <Check size={14} strokeWidth={3} />}
    </button>
  )
}

export function TaskRow({
  task,
  today,
  onToggle,
  onEdit,
}: {
  task: Task
  today: string
  onToggle: () => void
  onEdit: () => void
}) {
  const overdue = task.due && task.due < today && !task.completedOn
  return (
    <div className={`task-row ${task.completedOn ? 'row-done' : ''}`}>
      <CheckButton
        checked={Boolean(task.completedOn)}
        title={`Wykonanie zadania: ${task.title}`}
        onClick={onToggle}
      />
      <button
        className="row-label"
        onClick={onEdit}
        aria-label={`Edytuj zadanie: ${task.title}`}
      >
        <strong>{task.title}</strong>
        <span>
          {task.due
            ? task.due === today
              ? 'Dzisiaj'
              : shortDate(task.due)
            : 'Bez terminu'}
          {overdue && <em> · Zaległe</em>}
        </span>
      </button>
      <span
        className={`priority priority-${task.priority}`}
        title={`Priorytet: ${priorities[task.priority]}`}
      >
        <i />
        {priorities[task.priority]}
      </span>
    </div>
  )
}

export function EventRow({
  event,
  onEdit,
  conflict,
}: {
  event: PlannerEvent
  onEdit: () => void
  conflict?: boolean
}) {
  const Icon = categoryIcons[event.category]
  return (
    <button
      className="event-row"
      onClick={onEdit}
      aria-label={`Edytuj wydarzenie: ${event.title}`}
    >
      <span className="event-time">
        {event.allDay ? 'Cały dzień' : event.start}
      </span>
      <span className={`event-symbol tone-${event.category}`}>
        <Icon size={17} />
      </span>
      <span className="event-label">
        <strong>{event.title}</strong>
        <small>
          {event.allDay
            ? categories[event.category]
            : `${event.start} – ${event.end}`}
          {conflict && <em> · Konflikt</em>}
        </small>
      </span>
      <Chip category={event.category} />
    </button>
  )
}

export function HabitRow({
  habit,
  checked,
  onToggle,
  onEdit,
}: {
  habit: Habit
  checked: boolean
  onToggle: () => void
  onEdit: () => void
}) {
  const Icon = categoryIcons[habit.category]
  return (
    <div className={`habit-row ${checked ? 'row-done' : ''}`}>
      <span className={`habit-symbol tone-${habit.category}`}>
        <Icon size={17} />
      </span>
      <button
        className="row-label"
        onClick={onEdit}
        aria-label={`Edytuj nawyk: ${habit.title}`}
      >
        <strong>{habit.title}</strong>
      </button>
      <CheckButton
        checked={checked}
        title={`Wykonanie nawyku: ${habit.title}`}
        onClick={onToggle}
      />
    </div>
  )
}

export function Progress({
  count,
  total,
  kind,
}: {
  count: number
  total: number
  kind: 'tasks' | 'habits'
}) {
  const Icon = kind === 'tasks' ? ListChecks : Sparkles
  return (
    <div className={`progress-item progress-${kind}`}>
      <Icon size={18} />
      <span>{kind === 'tasks' ? 'Zadania' : 'Nawyki'}</span>
      <strong>
        {count}
        <small> / {total}</small>
      </strong>
      <progress
        max={total || 1}
        value={count}
        aria-label={kind === 'tasks' ? 'Postęp zadań' : 'Postęp nawyków'}
      />
    </div>
  )
}
