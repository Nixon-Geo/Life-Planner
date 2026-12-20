import { db, recordMeta, type PlannerEvent } from '../../data/db'
import type {
  CalendarBinding,
  CalendarFields,
  CalendarLink,
  CalendarRemote,
} from '../../data/googleCalendar'
import {
  calendarApi,
  decodeEvent,
  GoogleCalendarError,
  remoteEventId,
  type CalendarApi,
} from './api'
import type { GoogleSession } from './auth'
import { inferActivity, inferCategory } from '../capture'

const same = (left: CalendarFields, right: CalendarFields) =>
  left.title === right.title &&
  left.day === right.day &&
  left.start === right.start &&
  left.end === right.end &&
  left.allDay === right.allDay &&
  left.notes === right.notes

export function calendarFields(event: PlannerEvent): CalendarFields {
  const { title, day, start, end, allDay, notes } = event
  return { title, day, start, end, allDay, notes }
}

let active = false

async function exclusively<T>(callback: () => Promise<T>): Promise<T> {
  if (active) throw new Error('Synchronizacja jest już w toku.')
  active = true
  try {
    if (navigator.locks)
      return await navigator.locks.request(
        'lifeos-google-calendar',
        { ifAvailable: true },
        (lock) => {
          if (!lock)
            throw new Error(
              'Synchronizacja jest już uruchomiona w innej karcie.',
            )
          return callback()
        },
      )
    return await callback()
  } finally {
    active = false
  }
}

function checkAccount(session: GoogleSession, binding: CalendarBinding) {
  if (binding.account !== session.account)
    throw new Error(
      'Ten kalendarz jest powiązany z innym kontem Google. Wybierz wcześniej używane konto.',
    )
}

async function applyRemote(
  link: CalendarLink,
  remote: Extract<CalendarRemote, { kind: 'event' }>,
  event?: PlannerEvent,
) {
  if (event) {
    await db.events.update(event.id, {
      ...remote.fields,
      shareWithGoogle: true,
      updatedAt: new Date().toISOString(),
    })
  } else {
    const activity = inferActivity(remote.fields.title)
    await db.events.add({
      ...recordMeta(),
      ...remote.fields,
      id: link.localId,
      activity,
      category: inferCategory(remote.fields.title, activity),
      shareWithGoogle: true,
    })
  }
  await db.googleLinks.put({
    ...link,
    baseline: remote.fields,
    etag: remote.etag,
    conflict: undefined,
  })
}

async function pull(link: CalendarLink, remote: CalendarRemote) {
  // Always re-read the local event inside the transaction. It may have changed during the network request.
  return db.transaction('rw', [db.events, db.googleLinks], async () => {
    const current = await db.events.get(link.localId)
    const fields = current && calendarFields(current)
    const localChanged = !fields || !same(fields, link.baseline)
    if (remote.kind === 'unsupported') {
      await db.googleLinks.put({ ...link, conflict: remote })
      return
    }
    if (remote.kind === 'deleted') {
      if (current && localChanged)
        await db.googleLinks.put({ ...link, conflict: remote })
      else {
        if (current) await db.events.delete(current.id)
        await db.googleLinks.delete(link.localId)
      }
      return
    }
    if (fields && same(fields, remote.fields)) {
      if (link.etag !== remote.etag || link.conflict) {
        await db.googleLinks.put({
          ...link,
          baseline: remote.fields,
          etag: remote.etag,
          conflict: undefined,
        })
      }
    } else if (same(link.baseline, remote.fields)) {
      if (link.etag !== remote.etag || link.conflict) {
        await db.googleLinks.put({
          ...link,
          etag: remote.etag,
          conflict: undefined,
        })
      }
    } else if (localChanged) {
      await db.googleLinks.put({ ...link, etag: remote.etag, conflict: remote })
    } else {
      await applyRemote(link, remote, current)
    }
  })
}

async function beginLink(
  calendarId: string,
  remoteId: string,
  remote: Extract<CalendarRemote, { kind: 'event' }>,
) {
  await db.transaction('rw', [db.events, db.googleLinks], async () => {
    const link = {
      localId: crypto.randomUUID(),
      calendarId,
      remoteId,
      baseline: remote.fields,
      etag: remote.etag,
    }
    await applyRemote(link, remote)
  })
}

function statusIs(error: unknown, ...codes: number[]) {
  return error instanceof GoogleCalendarError && codes.includes(error.status)
}

async function readOrDeleted(
  api: CalendarApi,
  id: string,
): Promise<CalendarRemote> {
  try {
    return decodeEvent(await api.read(id))
  } catch (issue) {
    if (statusIs(issue, 404, 410)) return { kind: 'deleted' }
    throw issue
  }
}

async function send(api: CalendarApi, link: CalendarLink) {
  if (link.conflict) return
  const local = await db.events.get(link.localId)
  if (!link.etag) {
    if (!local) {
      const remote = await readOrDeleted(api, link.remoteId)
      await pull(link, remote)
      return
    }
    try {
      const remote = decodeEvent(await api.insert(link.remoteId, link.baseline))
      await pull(link, remote)
    } catch (issue) {
      // The server might have completed an interrupted insertion. Reuse its ID.
      if (!statusIs(issue, 409)) throw issue
      const remote = await readOrDeleted(api, link.remoteId)
      await pull(link, remote)
    }
    // Read again so a local edit made while the insertion was pending can be sent safely.
    const linked = await db.googleLinks.get(link.localId)
    if (linked?.etag && !linked.conflict) await send(api, linked)
    return
  }
  if (local && same(calendarFields(local), link.baseline)) return
  try {
    if (local) {
      const edited = calendarFields(local)
      const remote = decodeEvent(
        await api.update(link.remoteId, edited, link.etag),
      )
      await pull({ ...link, baseline: edited }, remote)
    } else {
      await api.remove(link.remoteId, link.etag)
      await db.googleLinks.delete(link.localId)
    }
  } catch (issue) {
    if (!statusIs(issue, 404, 410, 412)) throw issue
    await pull(link, await readOrDeleted(api, link.remoteId))
  }
}

export function bindCalendar(
  session: GoogleSession,
  clientId: string,
  existingId: string,
) {
  return exclusively(async () => {
    const existing = await db.googleBindings.get('google-calendar')
    if (existing) {
      checkAccount(session, existing)
      if (existing.clientId !== clientId)
        throw new Error(
          'Użyj identyfikatora klienta wcześniej powiązanego z tym kalendarzem.',
        )
      return existing
    }
    const calendarId =
      existingId || (await calendarApi(session).createCalendar()).id
    if (!calendarId)
      throw new Error('Google nie zwróciło identyfikatora kalendarza.')
    if (existingId) await calendarApi(session, calendarId).getCalendar()
    const binding: CalendarBinding = {
      key: 'google-calendar',
      account: session.account,
      calendarId,
      clientId,
    }
    await db.googleBindings.put(binding)
    return binding
  })
}

export function syncCalendar(session: GoogleSession) {
  return exclusively(async () => {
    const binding = await db.googleBindings.get('google-calendar')
    if (!binding) throw new Error('Najpierw połącz kalendarz LifeOS.')
    checkAccount(session, binding)
    const api = calendarApi(session, binding.calendarId)
    let full = !binding.cursor
    const download = await api.list(binding.cursor).catch((issue) => {
      if (full || !statusIs(issue, 410)) throw issue
      full = true
      return api.list()
    })
    const links = await db.googleLinks
      .where('calendarId')
      .equals(binding.calendarId)
      .toArray()
    const byRemote = new Map(links.map((link) => [link.remoteId, link]))
    const seen = new Set<string>()
    let unsupported = 0
    for (const raw of download.records) {
      if (typeof raw.id !== 'string' || !raw.id || seen.has(raw.id)) continue
      seen.add(raw.id)
      const remote = decodeEvent(raw)
      const link = byRemote.get(raw.id)
      if (link) await pull(link, remote)
      else if (remote.kind === 'event')
        await beginLink(binding.calendarId, raw.id, remote)
      if (remote.kind === 'unsupported') unsupported++
    }
    if (full) {
      for (const link of links) {
        if (link.etag && !seen.has(link.remoteId))
          await pull(link, { kind: 'deleted' })
      }
    }
    const outbound = await db.googleLinks
      .where('calendarId')
      .equals(binding.calendarId)
      .toArray()
    // Import writes precede cursor updates. Repeating a failed pass is safe because the remote ID is unique.
    const events = await db.events.toArray()
    const byId = new Map(events.map((event) => [event.id, event]))
    for (const link of outbound) {
      const event = byId.get(link.localId)
      // Skip unchanged records in memory. send re-reads writes after any network waits.
      if (event && link.etag && same(calendarFields(event), link.baseline))
        continue
      await send(api, link)
    }
    const selected = events.filter(
      (event) =>
        event.shareWithGoogle &&
        event.schoolStatus !== 'cancelled' &&
        !event.id.startsWith('example-') &&
        !event.id.startsWith('edu:'),
    )
    const linkedIds = new Set(outbound.map((link) => link.localId))
    for (const event of selected) {
      if (linkedIds.has(event.id)) continue
      const remoteId = await remoteEventId(event.id)
      const link = {
        localId: event.id,
        calendarId: binding.calendarId,
        remoteId,
        baseline: calendarFields(event),
        etag: '',
      }
      // Committing the pending link before calling Google gives retries the same remote ID.
      await db.googleLinks.add(link)
      await send(api, link)
    }
    await db.googleBindings.put({
      ...binding,
      cursor: download.cursor,
      lastSync: new Date().toISOString(),
    })
    return { unsupported }
  })
}

export function resolveCalendarConflict(
  preview: CalendarLink,
  revision: string | undefined,
  choice: 'local' | 'google',
) {
  return exclusively(async () => {
    const { localId } = preview
    // A replacement for a remote deletion must get a fresh ID because Google keeps tombstones.
    const replacementId = `lifeos${crypto.randomUUID().replaceAll('-', '')}`
    await db.transaction('rw', [db.events, db.googleLinks], async () => {
      const link = await db.googleLinks.get(localId)
      const local = await db.events.get(localId)
      if (
        !link?.conflict ||
        local?.updatedAt !== revision ||
        link.etag !== preview.etag ||
        link.conflict.kind !== preview.conflict?.kind
      )
        throw new Error('Wersje uległy zmianie. Sprawdź konflikt ponownie.')
      const remote = link.conflict
      if (remote.kind === 'unsupported')
        throw new Error(
          'Zmień zdarzenie w Google na pojedyncze wydarzenie jednodniowe, a potem zsynchronizuj.',
        )
      if (choice === 'google') {
        if (remote.kind === 'event') await applyRemote(link, remote, local)
        else {
          await db.events.delete(localId)
          await db.googleLinks.delete(localId)
        }
      } else if (remote.kind === 'event') {
        await db.googleLinks.put({
          ...link,
          etag: remote.etag,
          baseline: remote.fields,
          conflict: undefined,
        })
      } else if (local) {
        await db.googleLinks.put({
          ...link,
          remoteId: replacementId,
          etag: '',
          baseline: calendarFields(local),
          conflict: undefined,
        })
      } else {
        await db.googleLinks.delete(localId)
      }
    })
  })
}
