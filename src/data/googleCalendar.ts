export interface CalendarFields {
  title: string
  day: string
  start: string
  end: string
  allDay: boolean
  notes: string
}

export interface CalendarBinding {
  key: 'google-calendar'
  clientId: string
  account: string
  calendarId: string
  cursor?: string
  lastSync?: string
}

export type CalendarRemote =
  | { kind: 'event'; fields: CalendarFields; etag: string }
  | { kind: 'deleted' }
  | { kind: 'unsupported'; etag: string }

export interface CalendarLink {
  localId: string
  calendarId: string
  remoteId: string
  baseline: CalendarFields
  // An empty ETag is a persisted pending insertion.
  etag: string
  conflict?: CalendarRemote
}
