import Dexie, { type EntityTable } from 'dexie'
import { shiftDay, todayKey } from '../lib/dates'

import type { Category, CategoryStyle } from './categories'
import type { CalendarBinding, CalendarLink } from './googleCalendar'
import type { LessonStatus, StoredSchoolEntry } from './school'

export type { Category } from './categories'

export const priorities = {
  high: 'Wysoki',
  medium: 'Średni',
  low: 'Niski',
} as const
export type Priority = keyof typeof priorities

export interface RecordMeta {
  id: string
  createdAt: string
  updatedAt: string
}

export interface TimeSlot {
  day: string
  start: string
  end: string
}

export const activityKinds = {
  event: 'Wydarzenie',
  lesson: 'Lekcja',
  exam: 'Sprawdzian',
  quiz: 'Kartkówka',
  meeting: 'Spotkanie',
  studyBlock: 'Blok nauki',
} as const
export type ActivityKind = keyof typeof activityKinds

export interface Task extends RecordMeta {
  title: string
  due: string
  slot?: TimeSlot | null
  priority: Priority
  category: Category
  completedOn: string
  notes: string
}

export interface PlannerEvent extends RecordMeta {
  title: string
  day: string
  start: string
  end: string
  allDay: boolean
  activity?: ActivityKind
  schoolStatus?: LessonStatus
  shareWithGoogle?: boolean
  completedOn?: string
  category: Category
  notes: string
}

export interface Note extends RecordMeta {
  title: string
  body: string
  category: Category
}

export interface Habit extends RecordMeta {
  title: string
  category: Category
  weekdays: number[]
  startDay: string
}

export interface HabitLog {
  habitId: string
  day: string
  updatedAt: string
}

export const db = new Dexie('life-planner') as Dexie & {
  tasks: EntityTable<Task, 'id'>
  events: EntityTable<PlannerEvent, 'id'>
  categoryStyles: EntityTable<CategoryStyle, 'id'>
  notes: EntityTable<Note, 'id'>
  habits: EntityTable<Habit, 'id'>
  habitLogs: Dexie.Table<HabitLog, [string, string]>
  googleBindings: EntityTable<CalendarBinding, 'key'>
  googleLinks: EntityTable<CalendarLink, 'localId'>
  schoolEntries: EntityTable<StoredSchoolEntry, 'key'>
  settings: EntityTable<{ key: string; value: string }, 'key'>
}

db.version(1).stores({
  tasks: 'id, due, completedOn, updatedAt',
  events: 'id, day, updatedAt',
  habits: 'id, updatedAt',
  habitLogs: '[habitId+day], habitId, day',
  settings: 'key',
})

db.version(2).stores({
  tasks: 'id, due, completedOn, updatedAt, slot.day',
  notes: 'id, updatedAt',
})

db.version(3).stores({
  categoryStyles: 'id, updatedAt',
})

db.version(4).stores({
  schoolEntries: 'key, kind, day',
})

db.version(5).stores({
  googleBindings: 'key',
  googleLinks: 'localId, calendarId, &[calendarId+remoteId]',
})

export function recordMeta(existing?: RecordMeta): RecordMeta {
  const now = new Date().toISOString()
  return {
    id: existing?.id ?? crypto.randomUUID(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
}

export function isHabitDue(habit: Habit, day: string) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay()
  return day >= habit.startDay && habit.weekdays.includes(weekday)
}

export async function toggleTask(id: string) {
  await db.tasks
    .where('id')
    .equals(id)
    .modify((task) => {
      task.completedOn = task.completedOn ? '' : todayKey()
      task.updatedAt = new Date().toISOString()
    })
}

export async function toggleEvent(id: string) {
  await db.events
    .where('id')
    .equals(id)
    .modify((event) => {
      if (event.schoolStatus === 'cancelled') return
      event.completedOn = event.completedOn ? '' : todayKey()
      event.updatedAt = new Date().toISOString()
    })
}

export async function toggleHabit(habitId: string, day: string) {
  await db.transaction('rw', db.habits, db.habitLogs, async () => {
    const habit = await db.habits.get(habitId)
    if (!habit || day > todayKey() || !isHabitDue(habit, day)) return
    const key: [string, string] = [habitId, day]
    if (await db.habitLogs.get(key)) await db.habitLogs.delete(key)
    else
      await db.habitLogs.add({
        habitId,
        day,
        updatedAt: new Date().toISOString(),
      })
  })
}

export async function deleteHabit(id: string) {
  await db.transaction('rw', db.habits, db.habitLogs, async () => {
    await db.habitLogs.where('habitId').equals(id).delete()
    await db.habits.delete(id)
  })
}

const samplePrefix = 'example-'
const sampleKey = 'examples-installed'

export async function initializeData() {
  await db.transaction(
    'rw',
    db.tasks,
    db.events,
    db.habits,
    db.habitLogs,
    db.settings,
    async () => {
      if (await db.settings.get(sampleKey)) return
      const today = todayKey()
      const sample = (id: string) => ({
        ...recordMeta(),
        id: samplePrefix + id,
      })
      const task = { notes: '', completedOn: '', due: today }
      await db.tasks.bulkAdd([
        {
          ...task,
          ...sample('math'),
          title: 'Powtórzyć funkcje kwadratowe',
          category: 'study',
          priority: 'high',
        },
        {
          ...task,
          ...sample('english'),
          title: 'Oddać pracę z angielskiego',
          category: 'school',
          priority: 'medium',
        },
        {
          ...task,
          ...sample('outline'),
          title: 'Przygotować konspekt projektu',
          category: 'project',
          priority: 'low',
        },
        {
          ...task,
          ...sample('notes'),
          title: 'Uporządkować notatki z biologii',
          category: 'school',
          priority: 'low',
          completedOn: today,
        },
      ])
      const event = { day: today, allDay: false, notes: '' }
      await db.events.bulkAdd([
        {
          ...event,
          ...sample('lesson'),
          title: 'Lekcje w szkole',
          start: '08:00',
          end: '14:30',
          category: 'school',
          activity: 'lesson',
        },
        {
          ...event,
          ...sample('geography'),
          title: 'Nauka geografii',
          start: '16:00',
          end: '17:00',
          category: 'study',
          activity: 'studyBlock',
        },
        {
          ...event,
          ...sample('training'),
          title: 'Trening',
          start: '18:30',
          end: '19:30',
          category: 'sport',
        },
        {
          ...event,
          ...sample('test'),
          title: 'Sprawdzian z matematyki',
          start: '09:00',
          end: '09:45',
          category: 'deadline',
          activity: 'exam',
          day: shiftDay(today, 2),
        },
      ])
      const habit = {
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        startDay: shiftDay(today, -6),
      }
      await db.habits.bulkAdd([
        {
          ...habit,
          ...sample('read'),
          title: 'Czytanie 20 min',
          category: 'study',
        },
        {
          ...habit,
          ...sample('move'),
          title: 'Ruch 30 min',
          category: 'sport',
        },
        {
          ...habit,
          ...sample('water'),
          title: 'Szklanka wody rano',
          category: 'personal',
        },
      ])
      await db.habitLogs.add({
        habitId: samplePrefix + 'water',
        day: today,
        updatedAt: new Date().toISOString(),
      })
      await db.settings.add({ key: sampleKey, value: 'yes' })
    },
  )
}

export async function removeExamples() {
  await db.transaction(
    'rw',
    db.tasks,
    db.events,
    db.habits,
    db.habitLogs,
    db.settings,
    async () => {
      await db.tasks.where('id').startsWith(samplePrefix).delete()
      await db.events.where('id').startsWith(samplePrefix).delete()
      await db.habits.where('id').startsWith(samplePrefix).delete()
      await db.habitLogs.where('habitId').startsWith(samplePrefix).delete()
      await db.settings.put({ key: sampleKey, value: 'removed' })
    },
  )
}

export function examplesVisible() {
  return db.settings.get(sampleKey).then((setting) => setting?.value === 'yes')
}
