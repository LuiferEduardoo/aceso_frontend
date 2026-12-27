import {
  addDays,
  addWeeks,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
} from 'date-fns'
import { es } from 'date-fns/locale/es'

export interface DateRange {
  from: string
  to: string
}

/** Formats a Date as an ISO calendar date (yyyy-MM-dd) in local time. */
export function toIsoDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function today(): string {
  return toIsoDate(new Date())
}

export function parseIsoDate(value: string): Date {
  return parseISO(value)
}

/** Inclusive number of days covered by a date range. */
export function rangeLengthDays(from: string, to: string): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from)) + 1
}

export function lastDays(days: number, end: Date = new Date()): DateRange {
  return { from: toIsoDate(subDays(end, days - 1)), to: toIsoDate(end) }
}

/** The visible grid of a month calendar (whole weeks, Monday first). */
export function monthGrid(month: Date): { range: DateRange; days: Date[] } {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days: Date[] = []
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day)
  return { range: { from: toIsoDate(start), to: toIsoDate(end) }, days }
}

/** Index = backend weekday (0 = Monday .. 6 = Sunday). */
export const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const

/** Human list of backend weekdays, e.g. "Lun, Mié, Vie". */
export function describeWeekdays(weekdays: readonly number[]): string {
  return weekdays.map((day) => WEEKDAY_LABELS[day]).join(', ')
}

/** ISO date of the Monday of the week that contains `isoDate`. */
export function startOfIsoWeek(isoDate: string): string {
  return toIsoDate(startOfWeek(parseISO(isoDate), { weekStartsOn: 1 }))
}

export function shiftWeeks(isoDate: string, weeks: number): string {
  return toIsoDate(addWeeks(parseISO(isoDate), weeks))
}

/** Monday to Sunday of a week, e.g. "28 dic al 3 ene". */
export function formatWeekRange(monday: string): string {
  const start = parseISO(monday)
  const short = (date: Date) => format(date, 'd MMM', { locale: es })
  return `${short(start)} al ${short(addDays(start, 6))}`
}

/** Converts a `datetime-local` input value into an aware ISO datetime. */
export function localInputToIso(value: string): string {
  return new Date(value).toISOString()
}

/** Converts a Date into a `datetime-local` input value. */
export function toLocalInput(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

/** Today's ISO calendar date (yyyy-MM-dd) as seen in an IANA time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  // en-CA formats dates as yyyy-MM-dd.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
