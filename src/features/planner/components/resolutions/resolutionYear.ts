import { todayIn } from '@/shared/lib/dates'
import { PLANNER_TIMEZONE } from '../../api/types'

/** In December people plan the year ahead; the rest of the time they follow the current one. */
export function defaultResolutionYear(now: Date = new Date()): number {
  const [year, month] = todayIn(PLANNER_TIMEZONE, now).split('-').map(Number) as [number, number]
  return month === 12 ? year + 1 : year
}
