import type { ExerciseHistoryEntry } from '../../api/types'

export interface WeightPoint {
  date: string
  weight: number
}

/** Heaviest completed set per day, oldest first. Days without weights are left out. */
export function weightSeries(entries: ExerciseHistoryEntry[]): WeightPoint[] {
  const heaviest = new Map<string, number>()
  for (const { scheduled_date, sets } of entries) {
    for (const { weight_kg } of sets) {
      if (weight_kg != null) heaviest.set(scheduled_date, Math.max(weight_kg, heaviest.get(scheduled_date) ?? 0))
    }
  }
  return [...heaviest].map(([date, weight]) => ({ date, weight })).sort((a, b) => a.date.localeCompare(b.date))
}
