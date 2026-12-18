import { db, recordMeta, type PlannerEvent, type Task } from '../../data/db'
import type {
  SchoolEntry,
  SchoolImport,
  SchoolKind,
  StoredSchoolEntry,
} from '../../data/school'
import { schoolKey } from './files'

type LessonOrAssessment = Extract<
  SchoolEntry,
  { kind: 'lesson' | 'assessment' }
>
type Homework = Extract<SchoolEntry, { kind: 'homework' }>
type EventFields = Pick<
  PlannerEvent,
  'title' | 'day' | 'start' | 'end' | 'allDay' | 'activity' | 'notes'
>

function eventFields(entry: LessonOrAssessment): EventFields {
  return {
    title: entry.title,
    day: entry.day,
    start: entry.start,
    end: entry.end,
    allDay: !entry.start,
    activity: entry.kind === 'lesson' ? 'lesson' : entry.type,
    notes: entry.notes,
  }
}

function homeworkFields(
  entry: Homework,
): Pick<Task, 'title' | 'due' | 'notes'> {
  return { title: entry.title, due: entry.day, notes: entry.notes }
}

// Keep locally edited fields while letting the source revise fields the user left as imported.
function sourceUpdates<T extends object>(
  current: T,
  previous: T,
  incoming: T,
): Partial<T> {
  const changes: Partial<T> = {}
  for (const key of Object.keys(incoming) as (keyof T)[]) {
    if (current[key] === previous[key] && current[key] !== incoming[key])
      changes[key] = incoming[key]
  }
  return changes
}

async function mergeEvent(
  key: string,
  entry: LessonOrAssessment,
  previous?: StoredSchoolEntry,
) {
  const current = await db.events.get(key)
  const incoming = eventFields(entry)
  if (!previous && !current) {
    await db.events.add({
      ...recordMeta(),
      ...incoming,
      id: key,
      category: entry.kind === 'lesson' ? 'school' : 'deadline',
      schoolStatus: entry.status,
    })
  } else if (
    current &&
    previous &&
    (previous.kind === 'lesson' || previous.kind === 'assessment')
  ) {
    const original = eventFields(previous)
    const changes = sourceUpdates(current, original, incoming)
    const editedTime =
      current.day !== original.day ||
      current.start !== original.start ||
      current.end !== original.end ||
      current.allDay !== original.allDay
    if (editedTime) {
      // Treat the date and clock range as one edit, so the merge cannot create an invalid interval.
      delete changes.day
      delete changes.start
      delete changes.end
      delete changes.allDay
    }
    if (current.schoolStatus !== entry.status || Object.keys(changes).length) {
      await db.events.update(key, {
        ...changes,
        schoolStatus: entry.status,
        updatedAt: new Date().toISOString(),
      })
    }
  }
}

async function mergeHomework(
  key: string,
  entry: Homework,
  previous?: StoredSchoolEntry,
) {
  const current = await db.tasks.get(key)
  const incoming = homeworkFields(entry)
  if (!previous && !current) {
    await db.tasks.add({
      ...recordMeta(),
      ...incoming,
      id: key,
      priority: 'medium',
      category: 'school',
      completedOn: '',
    })
  } else if (current && previous?.kind === 'homework') {
    const changes = sourceUpdates(current, homeworkFields(previous), incoming)
    if (Object.keys(changes).length)
      await db.tasks.update(key, {
        ...changes,
        updatedAt: new Date().toISOString(),
      })
  }
}

function snapshot({
  key: _key,
  source: _source,
  revision: _revision,
  ...entry
}: StoredSchoolEntry) {
  return JSON.stringify(entry)
}

export interface ImportSummary {
  added: number
  updated: number
  unchanged: number
  older: number
}

export async function importSchool(
  data: SchoolImport,
  selected: SchoolKind[],
): Promise<ImportSummary> {
  const summary = { added: 0, updated: 0, unchanged: 0, older: 0 }
  const picked = data.entries.filter(({ entry }) =>
    selected.includes(entry.kind),
  )
  if (!picked.length) return summary
  return db.transaction(
    'rw',
    [db.schoolEntries, db.events, db.tasks, db.settings],
    async () => {
      const keys = picked.map(({ entry }) => schoolKey(data.source, entry))
      const known = await db.schoolEntries.bulkGet(keys)
      const changes: StoredSchoolEntry[] = []
      for (const [index, { entry, revision }] of picked.entries()) {
        const key = keys[index]
        const previous = known[index]
        if (revision && previous?.revision && revision < previous.revision) {
          summary.older++
          continue
        }
        const updated = {
          ...entry,
          key,
          source: data.source,
          revision: revision || previous?.revision || '',
        }
        if (previous && snapshot(previous) === JSON.stringify(entry)) {
          if (previous.revision !== updated.revision) changes.push(updated)
          summary.unchanged++
          continue
        }
        if (entry.kind === 'lesson' || entry.kind === 'assessment')
          await mergeEvent(key, entry, previous)
        else if (entry.kind === 'homework')
          await mergeHomework(key, entry, previous)
        changes.push(updated)
        if (previous) summary.updated++
        else summary.added++
      }
      await db.schoolEntries.bulkPut(changes)
      await db.settings.put({
        key: 'school-last-import',
        value: new Date().toISOString(),
      })
      return summary
    },
  )
}
