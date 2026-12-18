import ICAL from 'ical.js'
import { shiftDay, TIME_ZONE } from '../../lib/dates'
import type { SchoolImport } from '../../data/school'
import { parseSchoolEntry } from './files'

const warsawDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const warsawTime = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function wallTime(value: ICAL.Time, tzid: unknown) {
  const zone = tzid ?? value.zone.tzid
  if (!value.isDate && zone === 'UTC') {
    const date = value.toJSDate()
    return { day: warsawDate.format(date), time: warsawTime.format(date) }
  }
  if (!value.isDate && zone !== TIME_ZONE && zone !== 'floating') {
    throw new Error(
      'Obsługiwane strefy czasu to Europe/Warsaw i UTC oraz godziny lokalne bez strefy.',
    )
  }
  const padded = (number: number) => String(number).padStart(2, '0')
  return {
    day: `${value.year}-${padded(value.month)}-${padded(value.day)}`,
    time: value.isDate ? '' : `${padded(value.hour)}:${padded(value.minute)}`,
  }
}

export function parseIcs(contents: string): SchoolImport {
  let calendar: ICAL.Component
  try {
    calendar = new ICAL.Component(ICAL.parse(contents.replace(/^\uFEFF/, '')))
  } catch {
    throw new Error('Plik nie jest poprawnym kalendarzem ICS.')
  }
  if (calendar.name !== 'vcalendar')
    throw new Error('Plik musi zawierać jeden kalendarz ICS.')
  const components = calendar.getAllSubcomponents('vevent')
  if (components.length > 5000)
    throw new Error('Kalendarz zawiera więcej niż 5000 wpisów.')

  const entries = components.map((component, index) => {
    try {
      if (
        ['rrule', 'rdate', 'exrule', 'exdate'].some((property) =>
          component.hasProperty(property),
        )
      ) {
        throw new Error(
          'Serie cykliczne wymagają pliku z rozpisanymi wystąpieniami.',
        )
      }
      const event = new ICAL.Event(component)
      const recurrence = component.getFirstPropertyValue('recurrence-id')
      const start = event.startDate
      if (!event.uid || !start || !event.endDate || !event.summary) {
        throw new Error('Wymagane są UID, tytuł i pełna data rozpoczęcia.')
      }
      const startZone = component
        .getFirstProperty('dtstart')
        ?.getParameter('tzid')
      const from = wallTime(start, startZone)
      const endZone =
        component.getFirstProperty('dtend')?.getParameter('tzid') ??
        (component.hasProperty('dtend') ? undefined : startZone)
      const to = wallTime(event.endDate, endZone)
      if (
        start.isDate !== event.endDate.isDate ||
        (start.isDate ? to.day !== shiftDay(from.day, 1) : to.day !== from.day)
      ) {
        throw new Error('Wpis musi obejmować jeden dzień.')
      }
      const stamp =
        component.getFirstPropertyValue('last-modified') ??
        component.getFirstPropertyValue('dtstamp')
      const revision =
        stamp instanceof ICAL.Time && stamp.zone.tzid === 'UTC'
          ? stamp.toJSDate().toISOString()
          : ''
      const title = event.summary
      const status =
        component.getFirstPropertyValue('status') === 'CANCELLED'
          ? 'cancelled'
          : /^zastępstwo\b/iu.test(title)
            ? 'substitution'
            : 'scheduled'
      const type = /kartkówk/iu.test(title)
        ? 'quiz'
        : /sprawdzian/iu.test(title)
          ? 'exam'
          : undefined
      const entry = parseSchoolEntry({
        id: recurrence
          ? JSON.stringify([event.uid, String(recurrence)])
          : event.uid,
        kind: type ? 'assessment' : 'lesson',
        type,
        title,
        subject: title,
        day: from.day,
        start: from.time,
        end: to.time,
        status: type && status === 'substitution' ? 'scheduled' : status,
        notes: [event.location, event.description].filter(Boolean).join('\n'),
      })
      return { entry, revision }
    } catch (error) {
      throw new Error(
        `Wydarzenie ICS ${index + 1}. ${error instanceof Error ? error.message : 'Nieprawidłowy wpis.'}`,
      )
    }
  })
  return { source: 'ics-lublin', entries }
}
