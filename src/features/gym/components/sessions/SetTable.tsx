import { formatDistance, formatDuration, formatNumber } from '@/shared/lib/format'
import { Button, ConfirmButton, DataTable, type Column } from '@/shared/ui'
import type { ExerciseSet } from '../../api/types'
import { formatSetWeight } from './setWeight'

interface SetTableProps {
  sets: ExerciseSet[]
  onToggleCompleted: (set: ExerciseSet, completed: boolean) => void
  onEdit: (set: ExerciseSet) => void
  onDelete: (set: ExerciseSet) => void
}

export function SetTable({ sets, onToggleCompleted, onEdit, onDelete }: SetTableProps) {
  const columns: Column<ExerciseSet>[] = [
    { header: 'Serie', cell: (s) => s.set_number },
    // Second column so it can be ticked on a phone without scrolling the table.
    {
      header: 'Hecha',
      cell: (s) => (
        // The label pads the checkbox into a comfortable touch target.
        <label className="-m-2 inline-flex cursor-pointer p-2 align-middle">
          <input
            type="checkbox"
            className="size-5 cursor-pointer rounded accent-brand"
            aria-label={`Serie ${s.set_number} completada`}
            checked={s.completed}
            onChange={(event) => onToggleCompleted(s, event.target.checked)}
          />
        </label>
      ),
    },
    { header: 'Reps.', cell: (s) => formatNumber(s.reps) },
    { header: 'Peso', cell: formatSetWeight },
    { header: 'Duración', cell: (s) => formatDuration(s.duration_s) },
    { header: 'Distancia', cell: (s) => formatDistance(s.distance_m) },
    { header: 'RPE', cell: (s) => formatNumber(s.rpe) },
    { header: 'Intervalos', cell: (s) => s.intervals.length || '—' },
    {
      header: 'Acciones',
      cell: (s) => (
        <span className="flex gap-1">
          <Button size="sm" variant="secondary" onClick={() => onEdit(s)}>
            Editar
          </Button>
          <ConfirmButton onConfirm={() => onDelete(s)}>Eliminar</ConfirmButton>
        </span>
      ),
    },
  ]
  return <DataTable rows={sets} columns={columns} rowKey={(s) => s.id} caption="Series" />
}
