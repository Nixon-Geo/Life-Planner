import type { CalendarFields, CalendarRemote } from '../../data/googleCalendar'
import { shiftDay, TIME_ZONE } from '../../lib/dates'
import type { GoogleSession } from './auth'

const host = 'https://www.googleapis.com/calendar/v3/'
const dayFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const timeFormat = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

interface GoogleDate {
  date?: string
  dateTime?: string
}

export interface GoogleEvent {
  id: string
  etag?: string
  status?: string
  summary?: string
  description?: string
  recurrence?: string[]
  recurringEventId?: string
  eventType?: string
  start?: GoogleDate
  end?: GoogleDate
}

interface EventPage {
  items?: GoogleEvent[]
  nextPageToken?: string
  nextSyncToken?: string
}

export class GoogleCalendarError extends Error {
  constructor(public readonly status: number) {
    super(
      status === 401
        ? 'Sesja Google wygasła. Połącz konto ponownie.'
        : status === 403
          ? 'Google nie przyznało dostępu. Sprawdź konfigurację uprawnień i kalendarza.'
          : status === 404
            ? 'Kalendarz lub wydarzenie nie jest dostępne.'
            : status === 429
              ? 'Google ograniczył liczbę zapytań. Spróbuj ponownie później.'
              : 'Google Calendar nie wykonał operacji. Spróbuj ponownie.',
    )
  }
}

function timestamp(value?: string) {
  if (!value || !/(?:Z|[+-]\d\d:\d\d)$/.test(value)) return
  const date = new Date(value)
  if (Number.isFinite(date.getTime())) return date
}

export function decodeEvent(event: GoogleEvent): CalendarRemote {
  if (event.status === 'cancelled') return { kind: 'deleted' }
  const etag = event.etag ?? ''
  const unsupported: CalendarRemote = { kind: 'unsupported', etag }
  if (
    !etag ||
    event.recurrence?.length ||
    event.recurringEventId ||
    (event.eventType && event.eventType !== 'default')
  )
    return unsupported

  const title = event.summary ?? '(Bez tytułu)'
  const notes = event.description ?? ''
  const wholeDay = event.start?.date
  const lastDay = event.end?.date
  if (wholeDay && lastDay) {
    const date = new Date(`${wholeDay}T00:00:00Z`)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(wholeDay) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== wholeDay ||
      shiftDay(wholeDay, 1) !== lastDay
    )
      return unsupported
    return {
      kind: 'event',
      etag,
      fields: { title, day: wholeDay, start: '', end: '', allDay: true, notes },
    }
  }

  const from = timestamp(event.start?.dateTime)
  const to = timestamp(event.end?.dateTime)
  if (!from || !to) return unsupported
  const day = dayFormat.format(from)
  const start = timeFormat.format(from)
  const end = timeFormat.format(to)
  if (dayFormat.format(to) !== day || start >= end) return unsupported
  return {
    kind: 'event',
    etag,
    fields: { title, day, start, end, allDay: false, notes },
  }
}

function encodeEvent(fields: CalendarFields, patch = false) {
  const { day, start, end, allDay, title, notes } = fields
  return {
    summary: title,
    description: notes,
    start: allDay
      ? { date: day, ...(patch ? { dateTime: null, timeZone: null } : {}) }
      : {
          dateTime: `${day}T${start}:00`,
          timeZone: TIME_ZONE,
          ...(patch ? { date: null } : {}),
        },
    end: allDay
      ? {
          date: shiftDay(day, 1),
          ...(patch ? { dateTime: null, timeZone: null } : {}),
        }
      : {
          dateTime: `${day}T${end}:00`,
          timeZone: TIME_ZONE,
          ...(patch ? { date: null } : {}),
        },
  }
}

export async function remoteEventId(localId: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(localId),
  )
  return (
    'lifeos' +
    Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
  )
}

export function calendarApi(session: GoogleSession, calendarId = '') {
  const events = `calendars/${encodeURIComponent(calendarId)}/events`
  const itemPath = (id: string) => `${events}/${encodeURIComponent(id)}`

  async function request<T>(
    path: string,
    method = 'GET',
    body?: object,
    etag?: string,
  ) {
    if (Date.now() >= session.expiresAt) throw new GoogleCalendarError(401)
    const headers: Record<string, string> = {
      Authorization: `Bearer ${session.token}`,
    }
    if (etag) headers['If-Match'] = etag
    if (body) headers['Content-Type'] = 'application/json'
    const response = await fetch(host + path, {
      method,
      headers,
      body: body && JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) throw new GoogleCalendarError(response.status)
    return (response.status === 204 ? undefined : await response.json()) as T
  }

  return {
    createCalendar: () =>
      request<{ id: string }>('calendars', 'POST', {
        summary: 'LifeOS',
        timeZone: TIME_ZONE,
        description: 'Prywatny kalendarz synchronizowany przez LifeOS.',
      }),
    getCalendar: () =>
      request<{ id: string }>(`calendars/${encodeURIComponent(calendarId)}`),
    async list(cursor?: string) {
      const records: GoogleEvent[] = []
      const query = new URLSearchParams({
        showDeleted: 'true',
        maxResults: '250',
        fields:
          'nextSyncToken,nextPageToken,items(id,etag,status,summary,description,recurrence,recurringEventId,eventType,start,end)',
      })
      if (cursor) query.set('syncToken', cursor)
      const pages = new Set<string>()
      for (;;) {
        const page = await request<EventPage>(`${events}?${query}`)
        if (
          (page.items !== undefined && !Array.isArray(page.items)) ||
          page.items?.some(
            (item) => !item?.id || typeof item.id !== 'string',
          ) ||
          (page.nextPageToken
            ? typeof page.nextPageToken !== 'string' ||
              pages.has(page.nextPageToken)
            : typeof page.nextSyncToken !== 'string' ||
              !page.nextSyncToken.trim())
        ) {
          throw new Error('Google zwróciło niepełną listę. Spróbuj ponownie.')
        }
        records.push(...(page.items ?? []))
        if (!page.nextPageToken) return { records, cursor: page.nextSyncToken }
        pages.add(page.nextPageToken)
        query.set('pageToken', page.nextPageToken)
      }
    },
    read: (id: string) => request<GoogleEvent>(itemPath(id)),
    insert: (id: string, fields: CalendarFields) =>
      request<GoogleEvent>(`${events}?sendUpdates=none`, 'POST', {
        id,
        ...encodeEvent(fields),
      }),
    update: (id: string, fields: CalendarFields, etag: string) =>
      request<GoogleEvent>(
        `${itemPath(id)}?sendUpdates=none`,
        'PATCH',
        encodeEvent(fields, true),
        etag,
      ),
    remove: (id: string, etag: string) =>
      request<void>(
        `${itemPath(id)}?sendUpdates=none`,
        'DELETE',
        undefined,
        etag,
      ),
  }
}

export type CalendarApi = ReturnType<typeof calendarApi>
