import {
  attendanceLabels,
  schoolKinds,
  type SchoolEntry,
  type SchoolImport,
} from '../../data/school'

const limit = 2 * 1024 * 1024
const maximumEntries = 5000

function object(value: unknown): Record<string, unknown> {
  if (!value || Array.isArray(value) || typeof value !== 'object')
    throw new Error('Oczekiwano obiektu JSON.')
  return value as Record<string, unknown>
}

function text(
  value: unknown,
  label: string,
  maximum: number,
  optional = false,
) {
  if (optional && (value === undefined || value === '')) return ''
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > maximum ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value)
  ) {
    throw new Error(`Nieprawidłowe pole „${label}”.`)
  }
  return value.trim()
}

function choice<const T extends string>(
  value: unknown,
  options: readonly T[],
  label: string,
): T {
  if (!options.includes(value as T))
    throw new Error(`Nieobsługiwana wartość pola „${label}”.`)
  return value as T
}

export function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}

export function parseSchoolEntry(value: unknown): SchoolEntry {
  const item = object(value)
  const kind = choice(
    item.kind,
    Object.keys(schoolKinds) as (keyof typeof schoolKinds)[],
    'kind',
  )
  const day = text(item.day, 'day', 10)
  if (!validDay(day))
    throw new Error('Podaj poprawną datę w formacie RRRR-MM-DD.')
  const base = {
    id: text(item.id, 'id', 512),
    day,
    subject: text(item.subject, 'subject', 120),
    notes: text(item.notes, 'notes', 4000, true),
  }
  if (kind === 'grade')
    return { ...base, kind, value: text(item.value, 'value', 30) }
  if (kind === 'attendance') {
    return {
      ...base,
      kind,
      status: choice(
        item.status,
        Object.keys(attendanceLabels) as (keyof typeof attendanceLabels)[],
        'status',
      ),
    }
  }
  const title = text(item.title, 'title', 120)
  if (kind === 'homework') return { ...base, kind, title }
  const start = text(item.start, 'start', 5, true)
  const end = text(item.end, 'end', 5, true)
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/
  if (
    (start || end) &&
    (!clock.test(start) || !clock.test(end) || start >= end)
  ) {
    throw new Error('Godziny muszą określać dodatni przedział w obrębie dnia.')
  }
  if (kind === 'lesson') {
    return {
      ...base,
      kind,
      title,
      start,
      end,
      status: choice(
        item.status ?? 'scheduled',
        ['scheduled', 'substitution', 'cancelled'],
        'status',
      ),
    }
  }
  return {
    ...base,
    kind,
    title,
    start,
    end,
    type: choice(item.type, ['exam', 'quiz'], 'type'),
    status: choice(
      item.status ?? 'scheduled',
      ['scheduled', 'cancelled'],
      'status',
    ),
  }
}

export function schoolKey(source: string, entry: SchoolEntry) {
  return `edu:${JSON.stringify([source, entry.kind, entry.id])}`
}

function validateImport(data: SchoolImport) {
  if (!data.entries.length || data.entries.length > maximumEntries) {
    throw new Error(`Plik musi zawierać od 1 do ${maximumEntries} wpisów.`)
  }
  const seen = new Set<string>()
  for (const { entry } of data.entries) {
    const key = schoolKey(data.source, entry)
    if (seen.has(key))
      throw new Error('Plik zawiera powtórzone identyfikatory wpisów.')
    seen.add(key)
  }
  return data
}

function parseJson(contents: string): SchoolImport {
  const doc = object(JSON.parse(contents))
  if (doc.format !== 'life-os-school' || doc.version !== 1) {
    throw new Error(
      'Plik nie jest eksportem szkolnym Life OS w formacie JSON v1.',
    )
  }
  const source = text(doc.source, 'source', 64)
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(source))
    throw new Error('Identyfikator źródła ma nieprawidłowy format.')
  const timestamp = text(doc.exportedAt, 'exportedAt', 30)
  const date = new Date(timestamp)
  if (
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{3})?Z$/.test(
      timestamp,
    ) ||
    !validDay(timestamp.slice(0, 10)) ||
    !Number.isFinite(date.getTime())
  ) {
    throw new Error('Pole exportedAt musi być znacznikiem ISO w UTC.')
  }
  if (!Array.isArray(doc.entries) || doc.entries.length > maximumEntries)
    throw new Error('Nieprawidłowa lista wpisów.')
  return {
    source,
    entries: doc.entries.map((value, index) => {
      try {
        return { entry: parseSchoolEntry(value), revision: date.toISOString() }
      } catch (error) {
        throw new Error(
          `Wpis ${index + 1}. ${error instanceof Error ? error.message : 'Błędne dane.'}`,
        )
      }
    }),
  }
}

export async function readSchoolFile(file: File) {
  if (file.size > limit)
    throw new Error('Wybierz plik o rozmiarze najwyżej 2 MB.')
  const contents = await file.text()
  if (/\.ics$/i.test(file.name)) {
    const { parseIcs } = await import('./ics')
    return validateImport(parseIcs(contents))
  }
  if (!/\.json$/i.test(file.name)) throw new Error('Wybierz plik ICS lub JSON.')
  try {
    return validateImport(parseJson(contents.replace(/^\uFEFF/, '')))
  } catch (issue) {
    if (issue instanceof SyntaxError)
      throw new Error('Plik zawiera błędny JSON.')
    throw issue
  }
}
