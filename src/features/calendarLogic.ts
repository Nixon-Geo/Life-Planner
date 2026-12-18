import {
  activityKinds,
  type Category,
  type PlannerEvent,
  type Task,
  type TimeSlot,
} from '../data/db'

interface ScheduleFields extends TimeSlot {
  title: string
  category: Category
  allDay: boolean
  completedOn?: string
}

export type ScheduleItem = ScheduleFields &
  (
    | { kind: 'event'; entry: PlannerEvent }
    | { kind: 'slot' | 'due'; entry: Task }
  )

export function scheduleKey(item: ScheduleItem) {
  return `${item.kind}:${item.entry.id}`
}

export function isCancelled(item: ScheduleItem) {
  return item.kind === 'event' && item.entry.schoolStatus === 'cancelled'
}

export function scheduleType(item: ScheduleItem) {
  if (item.kind === 'event')
    return activityKinds[item.entry.activity ?? 'event']
  return item.kind === 'due' ? 'Termin zadania' : 'Zadanie'
}

export function scheduleItems(
  events: PlannerEvent[],
  tasks: Task[],
): ScheduleItem[] {
  const items: ScheduleItem[] = events.map((event) => ({
    ...event,
    kind: 'event',
    entry: event,
  }))
  for (const task of tasks) {
    if (task.slot)
      items.push({
        ...task,
        ...task.slot,
        allDay: false,
        kind: 'slot',
        entry: task,
      })
    if (task.due && task.due !== task.slot?.day) {
      items.push({
        ...task,
        day: task.due,
        start: '',
        end: '',
        allDay: true,
        kind: 'due',
        entry: task,
      })
    }
  }
  return items.sort(
    (a, b) =>
      a.day.localeCompare(b.day) ||
      Number(b.allDay) - Number(a.allDay) ||
      a.start.localeCompare(b.start) ||
      a.title.localeCompare(b.title, 'pl'),
  )
}

export function hasConflict(item: ScheduleItem, dayItems: ScheduleItem[]) {
  return (
    !item.allDay &&
    !isCancelled(item) &&
    dayItems.some(
      (other) =>
        other !== item &&
        other.day === item.day &&
        !other.allDay &&
        !isCancelled(other) &&
        item.start < other.end &&
        other.start < item.end,
    )
  )
}

export function freeSlots(
  items: ScheduleItem[],
  start = '07:00',
  end = '22:00',
) {
  const gaps: Pick<TimeSlot, 'start' | 'end'>[] = []
  let cursor = start
  if (
    items.some(
      (item) => item.kind === 'event' && item.allDay && !isCancelled(item),
    )
  )
    return gaps
  for (const item of items) {
    if (
      item.allDay ||
      isCancelled(item) ||
      item.end <= cursor ||
      item.start >= end
    )
      continue
    if (item.start > cursor) gaps.push({ start: cursor, end: item.start })
    cursor = item.end
  }
  if (cursor < end) gaps.push({ start: cursor, end })
  return gaps
}
