import { Clock3 } from 'lucide-react'
import { CheckButton } from './ui'
import {
  categoryVariables,
  CategoryBadge,
  CategoryLabel,
  useCategory,
} from './CategoryVisuals'
import {
  hasConflict,
  isCancelled,
  scheduleKey,
  scheduleType,
  type ScheduleItem,
} from '../features/calendarLogic'

export function Timeline({
  items,
  dayItems = items,
  currentTime,
  next,
  onEdit,
  onToggle,
}: {
  items: ScheduleItem[]
  dayItems?: ScheduleItem[]
  currentTime?: string
  next?: ScheduleItem
  onEdit: (item: ScheduleItem, focusTime?: boolean) => void
  onToggle: (item: ScheduleItem) => void
}) {
  return (
    <ul className="timeline">
      {items.map((item) => (
        <TimelineRow
          key={scheduleKey(item)}
          item={item}
          dayItems={dayItems}
          currentTime={currentTime}
          next={next === item}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      ))}
    </ul>
  )
}

function TimelineRow({
  item,
  dayItems,
  currentTime,
  next,
  onEdit,
  onToggle,
}: {
  item: ScheduleItem
  dayItems: ScheduleItem[]
  currentTime?: string
  next: boolean
  onEdit: (item: ScheduleItem, focusTime?: boolean) => void
  onToggle: (item: ScheduleItem) => void
}) {
  const cancelled = isCancelled(item)
  const active = Boolean(
    !cancelled &&
    currentTime &&
    !item.allDay &&
    item.start <= currentTime &&
    currentTime < item.end,
  )
  const status = cancelled
    ? 'Odwołane'
    : item.kind === 'event' && item.entry.schoolStatus === 'substitution'
      ? 'Zastępstwo'
      : active
        ? 'Teraz'
        : next
          ? 'Następne'
          : undefined
  const category = useCategory(item.category)
  const done = Boolean(item.completedOn)
  const kind = item.kind === 'event' ? 'wydarzenie' : 'zadanie'
  return (
    <li
      className={`timeline-row category-tinted ${active ? 'timeline-now' : ''} ${done || cancelled ? 'row-done' : ''}`}
      style={categoryVariables(category)}
    >
      <span className="timeline-time">
        {item.allDay ? (
          'Cały dzień'
        ) : (
          <>
            <strong>{item.start}</strong>
            <small>{item.end}</small>
          </>
        )}
      </span>
      <CategoryBadge category={item.category} iconOnly />
      <button
        className="row-label"
        aria-label={`Edytuj ${kind}: ${item.title}`}
        onClick={() => onEdit(item)}
      >
        <strong>{item.title}</strong>
        <span>
          {scheduleType(item)}
          <span className="category-inline">
            {' '}
            · <CategoryLabel category={item.category} />
          </span>
          {status && <b className="timeline-status"> · {status}</b>}
          {hasConflict(item, dayItems) && <em> · Konflikt</em>}
        </span>
      </button>
      <CategoryBadge category={item.category} />
      {!item.allDay && !cancelled && (
        <button
          className="icon-button timeline-edit"
          aria-label={`Zmień godzinę: ${item.title}`}
          onClick={() => onEdit(item, true)}
        >
          <Clock3 size={16} />
        </button>
      )}
      {!cancelled && (
        <CheckButton
          checked={done}
          title={`Wykonanie: ${item.title}`}
          onClick={() => onToggle(item)}
        />
      )}
    </li>
  )
}
