import { Link } from 'react-router'
import { describeWeekdays } from '@/shared/lib/dates'
import { Button, ConfirmButton } from '@/shared/ui'
import type { Routine } from '../../api/types'

interface RoutineListProps {
  routines: Routine[]
  exerciseNames: Map<number, string>
  onApply: (routine: Routine) => void
  onDelete: (routine: Routine) => void
}

export function RoutineList({ routines, exerciseNames, onApply, onDelete }: RoutineListProps) {
  return (
    <ul className="stagger grid gap-3 md:grid-cols-2">
      {routines.map((routine) => (
        <li key={routine.id} className="hover-lift flex flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-4">
          <div>
            <p className="font-medium">{routine.name}</p>
            {routine.weekdays.length > 0 && <p className="text-sm font-medium text-brand-ink">{describeWeekdays(routine.weekdays)}</p>}
            {routine.description && <p className="text-sm text-ink-muted">{routine.description}</p>}
          </div>
          <ol className="list-decimal pl-5 text-sm text-ink-soft">
            {[...routine.exercises]
              .sort((a, b) => a.position - b.position)
              .map((item) => (
                <li key={item.id}>
                  {exerciseNames.get(item.exercise_id) ?? `Ejercicio #${item.exercise_id}`}
                  {item.target_sets && item.target_reps ? ` — ${item.target_sets}×${item.target_reps}` : ''}
                  {item.target_weight_kg != null ? ` @ ${item.target_weight_kg} kg` : ''}
                </li>
              ))}
          </ol>
          <div className="mt-auto flex flex-wrap gap-1">
            <Button size="sm" onClick={() => onApply(routine)}>
              Aplicar a una fecha
            </Button>
            <Link
              to={`/gym/routines/${routine.id}`}
              className="inline-flex items-center rounded-xl border border-line-strong bg-surface-raised px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              Editar
            </Link>
            <ConfirmButton onConfirm={() => onDelete(routine)}>Eliminar</ConfirmButton>
          </div>
        </li>
      ))}
    </ul>
  )
}
