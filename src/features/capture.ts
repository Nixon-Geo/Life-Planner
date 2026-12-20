import type { ActivityKind, Category } from '../data/db'
import { asDate, shiftDay, timeLabel, toMinutes } from '../lib/dates'

export interface CaptureDraft {
  title: string
  kind: 'task' | 'event' | 'habit' | 'note'
  category: Category
  activity?: ActivityKind
  day?: string
  start?: string
  end?: string
}

const weekdays = [
  'niedzielę',
  'poniedziałek',
  'wtorek',
  'środę',
  'czwartek',
  'piątek',
  'sobotę',
]
const dayPhrase = new RegExp(
  `(?:^|\\s)(?:w(?:e)? )?(${weekdays.join('|')}|dzisiaj|dziś|pojutrze|jutro|\\d{4}-\\d{2}-\\d{2})(?=\\s|$)`,
  'iu',
)
const time = '(\\d{1,2})(?::([0-5]\\d))?'
const range = new RegExp(`(?:^|\\s)od ${time} do ${time}(?=\\s|$)`, 'iu')
const clock = new RegExp(`(?:^|\\s)o ${time}(?=\\s|$)`, 'iu')
const move = new RegExp(
  `^przenieś (jutrzejsz(?:y|ą|e)|dzisiejsz(?:y|ą|e)) (.+) na ${time}$`,
  'iu',
)
const duration =
  /(?:^|\s)przez (?:(godzinę)|(\d+)\s*(min(?:ut[ęy]?)?|godz(?:in[ęy]?)?\.?))(?=\s|$)/iu

function parseTime(hours: string, minutes = '0') {
  if (Number(hours) > 23)
    throw new Error('Wpisz poprawną godzinę w formacie 24-godzinnym.')
  return Number(hours) * 60 + Number(minutes)
}

export function inferActivity(title: string): ActivityKind {
  const lower = title.toLocaleLowerCase('pl').trim()
  return /sprawdzian/.test(lower)
    ? 'exam'
    : /kartkówk/.test(lower)
      ? 'quiz'
      : /spotkani/.test(lower)
        ? 'meeting'
        : /(?:(?:^|\s)lekcj|^szkoła(?:\s|$))/.test(lower)
          ? 'lesson'
          : /uczę|nauka|przygotowanie do olimpiady|powtórka/.test(lower)
            ? 'studyBlock'
            : 'event'
}

export function capture(
  text: string,
  today: string,
): CaptureDraft | { moveTitle: string; day: string; start: string } {
  let remaining = text.trim().replace(/\s+/g, ' ')
  const change = remaining.match(move)
  if (change) {
    return {
      moveTitle: change[2],
      day: change[1].toLowerCase().startsWith('jutrzejsz')
        ? shiftDay(today, 1)
        : today,
      start: timeLabel(parseTime(change[3], change[4])),
    }
  }
  if (/^przenieś\s/iu.test(remaining))
    throw new Error(
      'Podaj dzień i nazwę wydarzenia, np. „Przenieś jutrzejszy trening na 18”.',
    )
  if (
    /\b(?:codziennie|cotygodniowo|co tydzień|od poniedziałku do piątku)\b/iu.test(
      remaining,
    ) ||
    /(?:^|\s)od (?:poniedziałku|wtorku|środy|czwartku|piątku|soboty|niedzieli) do /iu.test(
      remaining,
    )
  ) {
    throw new Error(
      'Powtarzalne plany pojawią się w kolejnym etapie. Na razie możesz dodać pojedyncze wydarzenie lub nawyk.',
    )
  }

  const when = remaining.match(dayPhrase)
  let day: string | undefined
  if (when) {
    const value = when[1].toLocaleLowerCase('pl')
    const weekday = weekdays.indexOf(value)
    if (weekday !== -1)
      day = shiftDay(today, (weekday - asDate(today).getUTCDay() + 7) % 7)
    else if (value === 'jutro' || value === 'pojutrze')
      day = shiftDay(today, value === 'jutro' ? 1 : 2)
    else if (value === 'dziś' || value === 'dzisiaj') day = today
    else {
      day = value
      const date = asDate(day)
      if (
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== day
      ) {
        throw new Error('Wpisz poprawną datę.')
      }
    }
    remaining = remaining.replace(when[0], ' ').trim()
  }

  const times = remaining.match(range) ?? remaining.match(clock)
  const length = remaining.match(duration)
  if (length && (!times || times[3]))
    throw new Error(
      'Podaj godzinę rozpoczęcia oraz czas trwania albo zakres godzin.',
    )
  let start: string | undefined
  let end: string | undefined
  if (times) {
    const from = parseTime(times[1], times[2])
    const minutes = length?.[1]
      ? 60
      : length
        ? Number(length[2]) *
          (length[3].toLowerCase().startsWith('godz') ? 60 : 1)
        : 60
    const to = times[3] ? parseTime(times[3], times[4]) : from + minutes
    if (to <= from || to >= 1440)
      throw new Error('Wybierz godziny w obrębie jednego dnia.')
    start = timeLabel(from)
    end = timeLabel(to)
    remaining = remaining.replace(times[0], ' ').trim()
    if (length) remaining = remaining.replace(length[0], ' ').trim()
  }

  const prefix = remaining.match(/^(zadanie|notatka|nawyk)\s*:\s*/iu)
  const title = remaining
    .replace(prefix?.[0] ?? /^$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!title || title.length > 120)
    throw new Error('Podaj nazwę wpisu o długości do 120 znaków.')
  const lower = title.toLocaleLowerCase('pl')
  const activity = inferActivity(lower)
  const explicit = prefix?.[1].toLocaleLowerCase('pl')
  const kind =
    explicit === 'notatka'
      ? 'note'
      : explicit === 'nawyk'
        ? 'habit'
        : explicit === 'zadanie' ||
            /^(oddać|zrobić|wysłać|napisać|kupić)\s/.test(lower)
          ? 'task'
          : 'event'
  const category = inferCategory(lower, activity, kind)
  if ((kind === 'habit' || kind === 'note') && (day || start))
    throw new Error('Ustaw szczegóły tego wpisu w formularzu ręcznym.')
  return {
    title: title[0].toLocaleUpperCase('pl') + title.slice(1),
    kind,
    category,
    activity,
    day,
    start,
    end,
  }
}

export function inferCategory(
  title: string,
  activity: ActivityKind,
  kind: CaptureDraft['kind'] = 'event',
): Category {
  const lower = title.toLocaleLowerCase('pl')
  let category: Category = 'personal'
  if (kind === 'habit') category = 'routine'
  else if (activity === 'exam' || activity === 'quiz') category = 'deadline'
  else if (activity === 'lesson') category = 'school'
  else if (activity === 'studyBlock') category = 'study'
  else if (activity === 'meeting') category = 'social'
  else if (/trening|siłowni|bieganie/.test(lower)) category = 'sport'
  else if (/olimpiad/.test(lower)) category = 'study'
  else if (/projekt/.test(lower)) category = 'project'
  else if (kind === 'task') category = 'duty'
  return category
}

export function shiftedEnd(start: string, oldStart: string, oldEnd: string) {
  const end = toMinutes(start) + toMinutes(oldEnd) - toMinutes(oldStart)
  if (end >= 1440)
    throw new Error('Po zmianie wydarzenie kończyłoby się następnego dnia.')
  return timeLabel(end)
}
