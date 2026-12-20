import { ArrowUpRight, Check, Clock3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { priorities, type Habit, type Task } from '../data/db'
import { shortDate } from '../lib/dates'
import { CategoryBadge, CategoryLabel } from './CategoryVisuals'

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
  onSchedule,
}: {
  task: Task
  onSchedule?: () => void
  today: string
  onToggle: () => void
  onEdit: () => void
}) {
  const missed = task.slot && task.slot.day < today && !task.completedOn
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
          <span className="category-inline">
            {' '}
            · <CategoryLabel category={task.category} />
          </span>
          {overdue && <em> · Zaległe</em>}
          {missed && <em> · Minął blok</em>}
          {task.slot && (
            <>
              {' '}
              · Blok {shortDate(task.slot.day)}, {task.slot.start}–
              {task.slot.end}
            </>
          )}
        </span>
      </button>
      <CategoryBadge category={task.category} />
      <span
        className={`priority priority-${task.priority}`}
        title={`Priorytet: ${priorities[task.priority]}`}
      >
        <i />
        {priorities[task.priority]}
      </span>
      {onSchedule && (
        <button
          className="icon-button timeline-edit"
          aria-label={`Zaplanuj zadanie: ${task.title}`}
          onClick={onSchedule}
        >
          <Clock3 size={16} />
        </button>
      )}
    </div>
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
  return (
    <div className={`habit-row ${checked ? 'row-done' : ''}`}>
      <CategoryBadge category={habit.category} iconOnly />
      <button
        className="row-label"
        onClick={onEdit}
        aria-label={`Edytuj nawyk: ${habit.title}`}
      >
        <strong>{habit.title}</strong>
        <span>
          <CategoryLabel category={habit.category} />
        </span>
      </button>
      <CheckButton
        checked={checked}
        title={`Wykonanie nawyku: ${habit.title}`}
        onClick={onToggle}
      />
    </div>
  )
}
