import { db } from './db'
import { TIME_ZONE, todayKey } from '../lib/dates'

// Deliberate allowlist. Google account identifiers, cursors and link snapshots
// are connection state, not user content and must stay in this browser.
export async function downloadArchive(theme: 'dark' | 'light') {
  const tables = [
    db.tasks,
    db.events,
    db.habits,
    db.habitLogs,
    db.notes,
    db.categoryStyles,
    db.schoolEntries,
    db.settings,
  ]
  const data = await db.transaction('r', tables, async () => {
    const [
      tasks,
      events,
      habits,
      habitLogs,
      notes,
      categoryStyles,
      schoolEntries,
      settings,
    ] = await Promise.all([
      db.tasks.toArray(),
      db.events.toArray(),
      db.habits.toArray(),
      db.habitLogs.toArray(),
      db.notes.toArray(),
      db.categoryStyles.toArray(),
      db.schoolEntries.toArray(),
      db.settings
        .where('key')
        .anyOf('examples-installed', 'school-last-import')
        .toArray(),
    ])
    return {
      tasks,
      events: events.map(({ shareWithGoogle: _share, ...event }) => event),
      habits,
      habitLogs,
      notes,
      categoryStyles,
      schoolEntries,
      settings,
      theme,
    }
  })
  const archive = {
    format: 'life-os-archive',
    version: 1,
    schema: db.verno,
    timeZone: TIME_ZONE,
    exportedAt: new Date().toISOString(),
    data,
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(archive, null, 2)], {
      type: 'application/json',
    }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `life-os-archive-${todayKey()}.json`
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
