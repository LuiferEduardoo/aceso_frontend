import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale/es'
import { TimeLineChart } from '@/shared/ui/charts/TimeLineChart'
import type { ExerciseHistoryEntry } from '../../api/types'
import { weightSeries } from './weightSeries'

interface WeightHistoryChartProps {
  entries: ExerciseHistoryEntry[]
  /** There are older entries that have not been loaded yet. */
  partial: boolean
}

export function WeightHistoryChart({ entries, partial }: WeightHistoryChartProps) {
  const points = weightSeries(entries)
  // A single day has no trend, and cardio work has no weights at all.
  if (points.length < 2) return null
  return (
    <section>
      <h3 className="font-semibold">Peso máximo por día (kg)</h3>
      {partial && <p className="text-sm text-ink-muted">Solo incluye las sesiones cargadas abajo.</p>}
      <TimeLineChart
        label="Peso máximo (kg)"
        data={points.map((p) => ({ x: format(parseISO(p.date), 'd MMM yy', { locale: es }), y: p.weight }))}
      />
    </section>
  )
}
