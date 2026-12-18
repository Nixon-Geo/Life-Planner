import { Inbox, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { CardHeading, Empty, TaskRow } from '../components/ui'
import type { Task } from '../data/db'

const filters = {
  open: 'Do zrobienia',
  done: 'Wykonane',
  all: 'Wszystkie',
} as const
const priorityRank = { high: 0, medium: 1, low: 2 }

export function Tasks({
  today,
  tasks,
  onEdit,
  onToggle,
  onSchedule,
}: {
  today: string
  tasks: Task[]
  onEdit: (task?: Task) => void
  onSchedule: (task: Task) => void
  onToggle: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<keyof typeof filters>('open')
  const visible = tasks
    .filter(
      (task) =>
        (filter === 'all' ||
          Boolean(task.completedOn) === (filter === 'done')) &&
        `${task.title} ${task.notes}`
          .toLocaleLowerCase('pl')
          .includes(query.trim().toLocaleLowerCase('pl')),
    )
    .sort(
      (a, b) =>
        Number(Boolean(a.completedOn)) - Number(Boolean(b.completedOn)) ||
        (a.due || '9999').localeCompare(b.due || '9999') ||
        priorityRank[a.priority] - priorityRank[b.priority],
    )

  return (
    <>
      <div className="page-intro">
        <div>
          <h1>Zadania</h1>
          <p>Zapisuj obowiązki, terminy i priorytety.</p>
        </div>
        <button className="primary" onClick={() => onEdit()}>
          <Plus size={18} /> Dodaj zadanie
        </button>
      </div>
      <section className="card">
        <CardHeading icon={<Inbox size={18} />} title="Lista zadań" />
        <div className="list-tools">
          <div className="segments" aria-label="Filtr zadań">
            {Object.entries(filters).map(([key, label]) => (
              <button
                key={key}
                aria-pressed={filter === key}
                onClick={() => setFilter(key as keyof typeof filters)}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="search-field">
            <Search size={16} />
            <input
              type="search"
              aria-label="Szukaj zadań"
              placeholder="Szukaj zadań"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        {visible.length ? (
          visible.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              onEdit={() => onEdit(task)}
              onSchedule={() => onSchedule(task)}
              onToggle={() => onToggle(task.id)}
            />
          ))
        ) : (
          <Empty>Nie znaleziono zadań w tym widoku.</Empty>
        )}
      </section>
    </>
  )
}
