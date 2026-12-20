import type { Table, UpdateSpec } from 'dexie'
import { db, type RecordMeta } from './db'

// Check the revision under the same write lock as the change, including across tabs.
async function assertCurrent<T extends RecordMeta, I>(
  table: Table<T, string, I>,
  original: T,
) {
  const current = await table.get(original.id)
  if (!current) throw new Error('Wpis został już usunięty.')
  if (current.updatedAt !== original.updatedAt)
    throw new Error(
      'Wpis zmienił się podczas edycji. Skopiuj swoje poprawki i otwórz go ponownie. Nowsza wersja jest bezpieczna.',
    )
}

export function updateEntry<T extends RecordMeta, I>(
  table: Table<T, string, I>,
  original: T,
  changes: UpdateSpec<NoInfer<I>>,
) {
  return db.transaction('rw', table, async () => {
    await assertCurrent(table, original)
    await table.update(original.id, changes)
  })
}

export function removeEntry<T extends RecordMeta, I>(
  table: Table<T, string, I>,
  original: T,
) {
  const habit = table.name === db.habits.name
  return db.transaction(
    'rw',
    habit ? [table, db.habitLogs] : [table],
    async () => {
      await assertCurrent(table, original)
      if (habit)
        await db.habitLogs.where('habitId').equals(original.id).delete()
      await table.delete(original.id)
    },
  )
}
