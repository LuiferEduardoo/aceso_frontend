import { Link } from 'react-router'
import { formatDate, formatDistance, formatDuration, formatNumber } from '@/shared/lib/format'
import { DataTable, type Column } from '@/shared/ui'
import type { ExerciseHistoryEntry, ExerciseSet, SetInterval } from '../../api/types'
import { formatSetWeight } from '../sessions/setWeight'

interface MetricColumn<T> extends Column<T> {
  has: (row: T) => boolean
}

const SET_COLUMNS: MetricColumn<ExerciseSet>[] = [
  { header: 'Serie', cell: (s) => s.set_number, has: () => true },
  { header: 'Peso', cell: formatSetWeight, has: (s) => s.weight_kg != null || s.added_weight_kg != null },
  { header: 'Reps.', cell: (s) => formatNumber(s.reps), has: (s) => s.reps != null },
  { header: 'Duración', cell: (s) => formatDuration(s.duration_s), has: (s) => s.duration_s != null },
  { header: 'Distancia', cell: (s) => formatDistance(s.distance_m), has: (s) => s.distance_m != null },
  { header: 'RPE', cell: (s) => formatNumber(s.rpe), has: (s) => s.rpe != null },
]

// Speed has no unit: the backend stores whatever the machine shows (km/h or similar).
const INTERVAL_COLUMNS: MetricColumn<SetInterval>[] = [
  { header: 'Intervalo', cell: (i) => i.position, has: () => true },
  { header: 'Duración', cell: (i) => formatDuration(i.duration_s), has: (i) => i.duration_s != null },
  { header: 'Distancia', cell: (i) => formatDistance(i.distance_m), has: (i) => i.distance_m != null },
  { header: 'Velocidad', cell: (i) => formatNumber(i.speed), has: (i) => i.speed != null },
  { header: 'Inclinación', cell: (i) => formatNumber(i.incline_pct, ' %'), has: (i) => i.incline_pct != null },
  { header: 'Nivel', cell: (i) => formatNumber(i.level), has: (i) => i.level != null },
]

/** Lifting and cardio log different metrics: show only the columns with data. */
function used<T>(columns: MetricColumn<T>[], rows: T[]): Column<T>[] {
  return columns.filter((column) => rows.some(column.has))
}

export function HistoryEntryList({ entries }: { entries: ExerciseHistoryEntry[] }) {
  return (
    <ul aria-label="Sesiones" className="flex flex-col gap-4">
      {entries.map((entry) => (
        <li key={entry.session_exercise_id} className="rounded-2xl border border-line p-4">
          <h3 className="mb-2 font-semibold">
            <Link to={`/gym/sessions/${entry.session_id}`} className="text-brand-ink hover:underline">
              {formatDate(entry.scheduled_date)}
            </Link>
          </h3>
          <DataTable
            rows={entry.sets}
            columns={used(SET_COLUMNS, entry.sets)}
            rowKey={(s) => s.id}
            caption={`Series del ${formatDate(entry.scheduled_date)}`}
          />
          {entry.sets
            .filter((set) => set.intervals.length > 0)
            .map((set) => (
              <div key={set.id} className="mt-3 rounded-xl bg-surface-muted/50 p-2">
                <p className="px-3 pt-1 text-sm font-semibold text-ink-soft">Intervalos de la serie {set.set_number}</p>
                <DataTable
                  rows={set.intervals}
                  columns={used(INTERVAL_COLUMNS, set.intervals)}
                  rowKey={(i) => i.position}
                  caption={`Intervalos de la serie ${set.set_number}`}
                />
              </div>
            ))}
        </li>
      ))}
    </ul>
  )
}
