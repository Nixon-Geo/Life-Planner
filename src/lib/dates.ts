export const TIME_ZONE = 'Europe/Warsaw'

const dayKey = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function todayKey() {
  return dayKey.format(new Date())
}

export function asDate(day: string) {
  return new Date(`${day}T12:00:00Z`)
}

export function dateLabel(day: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('pl-PL', {
    ...options,
    timeZone: TIME_ZONE,
  }).format(asDate(day))
}

export function shiftDay(day: string, offset: number) {
  const date = asDate(day)
  date.setUTCDate(date.getUTCDate() + offset)
  return dayKey.format(date)
}

export function shiftMonth(day: string, offset: number) {
  const date = asDate(day)
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + offset)
  return dayKey.format(date)
}

export function weekStart(day: string) {
  const weekday = (asDate(day).getUTCDay() + 6) % 7
  return shiftDay(day, -weekday)
}

export function dateRange(start: string, length: number) {
  return Array.from({ length }, (_, index) => shiftDay(start, index))
}

export function shortDate(day: string) {
  return dateLabel(day, { day: 'numeric', month: 'short' })
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

const wallClock = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function warsawClock() {
  const now = new Date()
  return { day: dayKey.format(now), time: wallClock.format(now) }
}

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function timeLabel(minutes: number) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0')
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`
}
