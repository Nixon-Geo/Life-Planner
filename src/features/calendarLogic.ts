import type { PlannerEvent } from '../data/db'

export function eventOrder(a: PlannerEvent, b: PlannerEvent) {
  return (
    Number(b.allDay) - Number(a.allDay) ||
    a.start.localeCompare(b.start) ||
    a.title.localeCompare(b.title, 'pl')
  )
}

export function hasConflict(event: PlannerEvent, events: PlannerEvent[]) {
  if (event.allDay) return false
  return events.some(
    (other) =>
      other.id !== event.id &&
      other.day === event.day &&
      !other.allDay &&
      event.start < other.end &&
      other.start < event.end,
  )
}
