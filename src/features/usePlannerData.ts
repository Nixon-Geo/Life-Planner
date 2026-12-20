import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db, examplesVisible } from '../data/db'
import { mergeCategories } from '../data/categories'
import { scheduleItems } from './calendarLogic'

// Read each independent view separately. A habit check must not reload the calendar.
export function usePlannerData(today: string, page: string) {
  const plan = useLiveQuery(() =>
    db.transaction('r', [db.tasks, db.events], async () => {
      const [tasks, events] = await Promise.all([
        db.tasks.toArray(),
        db.events.toArray(),
      ])
      return { tasks, events, schedule: scheduleItems(events, tasks) }
    }),
  )
  const habits = useLiveQuery(() => db.habits.toArray())
  const logs = useLiveQuery(
    () => db.habitLogs.where('day').equals(today).toArray(),
    [today],
  )
  const notes = useLiveQuery(
    async () => (page === 'notes' ? db.notes.toArray() : []),
    [page === 'notes'],
  )
  const examples = useLiveQuery(examplesVisible)
  const styles = useLiveQuery(() => db.categoryStyles.toArray())
  const categories = useMemo(() => mergeCategories(styles ?? []), [styles])
  if (!plan || !habits || !logs || !notes || !styles || examples === undefined)
    return
  return { ...plan, habits, logs, notes, examples, categories }
}
