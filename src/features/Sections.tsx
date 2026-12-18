import {
  CalendarDays,
  ChevronRight,
  GraduationCap,
  ListTodo,
  NotebookPen,
  Plus,
  Settings2,
  Sparkles,
} from 'lucide-react'
import { CardHeading, Empty } from '../components/ui'
import { Timeline } from '../components/Timeline'
import { CategoryBadge } from '../components/CategoryVisuals'
import type { ActivityKind, Note } from '../data/db'
import { shortDate } from '../lib/dates'
import type { ScheduleItem } from './calendarLogic'
import { SchoolResults } from './school/SchoolResults'

export function SectionLinks({ section }: { section: 'growth' | 'more' }) {
  const links =
    section === 'growth'
      ? [{ href: '#habits', label: 'Nawyki', icon: Sparkles }]
      : [
          { href: '#tasks', label: 'Zadania', icon: ListTodo },
          { href: '#notes', label: 'Notatki', icon: NotebookPen },
          {
            href: '#settings',
            label: 'Ustawienia i integracje',
            icon: Settings2,
          },
        ]
  return (
    <>
      <div className="page-intro compact-intro">
        <h1>{section === 'growth' ? 'Rozwój' : 'Więcej'}</h1>
      </div>
      <div className="section-links">
        {links.map(({ href, label, icon: Icon }) => (
          <a key={href} href={href} className="card section-link">
            <span className="heading-icon">
              <Icon size={18} />
            </span>
            <strong>{label}</strong>
            <ChevronRight size={17} />
          </a>
        ))}
      </div>
    </>
  )
}

export function School({
  today,
  items,
  onEdit,
  onToggle,
  onAdd,
}: {
  today: string
  items: ScheduleItem[]
  onEdit: (item: ScheduleItem, focusTime?: boolean) => void
  onToggle: (item: ScheduleItem) => void
  onAdd: (activity: ActivityKind) => void
}) {
  const school = items.filter(
    (item) =>
      item.day >= today &&
      (item.category === 'school' ||
        (item.kind === 'event' &&
          ['lesson', 'exam', 'quiz'].includes(item.entry.activity ?? 'event'))),
  )
  const days = [...new Set(school.map((item) => item.day))].slice(0, 14)
  return (
    <>
      <div className="page-intro compact-intro">
        <h1>Szkoła</h1>
        <div className="inline-actions">
          <button className="secondary" onClick={() => onAdd('lesson')}>
            <Plus size={16} /> Lekcja
          </button>
          <button className="primary" onClick={() => onAdd('exam')}>
            <Plus size={16} /> Sprawdzian
          </button>
          <button className="secondary" onClick={() => onAdd('quiz')}>
            <Plus size={16} /> Kartkówka
          </button>
        </div>
      </div>
      <section className="card">
        <CardHeading
          icon={<GraduationCap size={18} />}
          title="Najbliższe wpisy szkolne"
        />
        {days.length ? (
          days.map((day) => (
            <section key={day} className="agenda-day">
              <h3 className="school-date">
                <CalendarDays size={15} />
                {shortDate(day)}
              </h3>
              <Timeline
                items={school.filter((item) => item.day === day)}
                dayItems={items.filter((item) => item.day === day)}
                onEdit={onEdit}
                onToggle={onToggle}
              />
            </section>
          ))
        ) : (
          <Empty>Brak lekcji i terminów szkolnych od dziś.</Empty>
        )}
      </section>
      <SchoolResults />
    </>
  )
}

export function Notes({
  notes,
  onEdit,
}: {
  notes: Note[]
  onEdit: (note?: Note) => void
}) {
  return (
    <>
      <div className="page-intro compact-intro">
        <h1>Notatki</h1>
        <button className="primary" onClick={() => onEdit()}>
          <Plus size={17} /> Notatka
        </button>
      </div>
      <section className="card">
        {notes.length ? (
          [...notes]
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            .map((note) => (
              <button
                key={note.id}
                className="upcoming-row note-row"
                onClick={() => onEdit(note)}
              >
                <CategoryBadge category={note.category} iconOnly />
                <span className="event-label">
                  <strong>{note.title}</strong>
                  <small>{note.body}</small>
                </span>
                <ChevronRight size={17} />
              </button>
            ))
        ) : (
          <Empty>Brak notatek.</Empty>
        )}
      </section>
    </>
  )
}
