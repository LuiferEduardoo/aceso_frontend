import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Card, EmptyState, ErrorMessage, QueryBoundary } from '@/shared/ui'
import type { HistoryFilters } from '../../api/types'
import { useExerciseHistory, useExercises } from '../../hooks/useExercises'
import { AnimationDisclosure } from '../catalog/AnimationDisclosure'
import { HistoryEntryList } from './HistoryEntryList'
import { HistoryFiltersForm } from './HistoryFiltersForm'
import { WeightHistoryChart } from './WeightHistoryChart'

export function ExerciseHistoryContainer({ exerciseId }: { exerciseId: number }) {
  const [filters, setFilters] = useState<HistoryFilters>({})
  const exercises = useExercises()
  const history = useExerciseHistory(exerciseId, filters)

  const exercise = exercises.data?.find((e) => e.id === exerciseId)
  const name = exercise?.name ?? `Ejercicio #${exerciseId}`
  const filtered = Boolean(filters.from || filters.to)
  // A failed "load more" must not replace the entries already on screen.
  const firstLoad = { isPending: history.isPending, data: history.data, error: history.data ? null : history.error }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/gym/exercises" className="self-start text-sm text-brand-ink underline">
        ← Ejercicios
      </Link>
      <Card title={`Historial de ${name}`}>
        <AnimationDisclosure exercise={exercise} />
        <HistoryFiltersForm onChange={setFilters} />
        <QueryBoundary query={firstLoad}>
          {(entries) =>
            entries.length === 0 ? (
              <EmptyState
                title={filtered ? 'No hay series completadas en estas fechas' : 'Aún no hay historial'}
                description="Aquí solo aparecen las series marcadas como hechas; completar la sesión no marca sus series."
              />
            ) : (
              <div className="flex flex-col gap-6">
                <WeightHistoryChart entries={entries} partial={history.hasNextPage} />
                <HistoryEntryList entries={entries} />
                <ErrorMessage error={history.error} title="No se pudo actualizar el historial" />
                {history.hasNextPage && (
                  <Button
                    variant="secondary"
                    className="self-center"
                    loading={history.isFetchingNextPage}
                    onClick={() => void history.fetchNextPage()}
                  >
                    Cargar más
                  </Button>
                )}
              </div>
            )
          }
        </QueryBoundary>
      </Card>
    </div>
  )
}
