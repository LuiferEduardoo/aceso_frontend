import type { DateRange } from '@/shared/lib/dates'
import type { CatalogFilters, HistoryFilters } from '../api/types'

export const gymKeys = {
  all: ['gym'] as const,
  exercises: () => [...gymKeys.all, 'exercises'] as const,
  exercisePhoto: (id: number, version: string | null) => [...gymKeys.exercises(), id, 'photo', version] as const,
  // Entries say which exercise of the user is linked, so exercise changes refresh them too.
  catalog: () => [...gymKeys.all, 'catalog'] as const,
  catalogSearch: (filters: CatalogFilters) => [...gymKeys.catalog(), 'search', filters] as const,
  catalogEntry: (id: string) => [...gymKeys.catalog(), 'entry', id] as const,
  routines: () => [...gymKeys.all, 'routines'] as const,
  routine: (id: number) => [...gymKeys.routines(), id] as const,
  sessions: () => [...gymKeys.all, 'sessions'] as const,
  sessionRange: (range: DateRange) => [...gymKeys.sessions(), 'range', range.from, range.to] as const,
  session: (id: number) => [...gymKeys.sessions(), 'detail', id] as const,
  // Both derive from logged sets, so they live under `sessions` and refresh with any session change.
  weightSuggestions: (sessionId: number) => [...gymKeys.sessions(), 'weight-suggestions', sessionId] as const,
  exerciseHistory: (exerciseId: number, filters: HistoryFilters) =>
    [...gymKeys.sessions(), 'exercise-history', exerciseId, filters.from ?? null, filters.to ?? null] as const,
}
