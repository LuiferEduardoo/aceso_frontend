import { Link } from 'react-router'
import { formatWeight } from '@/shared/lib/format'
import { Badge, Button, ConfirmButton } from '@/shared/ui'
import { EQUIPMENT_LABELS, EXERCISE_TYPE_LABELS, MUSCLE_GROUP_LABELS, type Exercise } from '../../api/types'
import { ExerciseThumbnail } from './ExerciseThumbnail'

interface ExerciseListProps {
  exercises: Exercise[]
  onEdit: (exercise: Exercise) => void
  onDelete: (exercise: Exercise) => void
}

export function ExerciseList({ exercises, onEdit, onDelete }: ExerciseListProps) {
  return (
    <ul className="stagger divide-y divide-line">
      {exercises.map((exercise) => (
        <li key={exercise.id} className="flex flex-wrap items-center gap-3 py-3">
          <ExerciseThumbnail exercise={exercise} />
          <div className="min-w-0 flex-1 basis-40">
            <p className="font-medium">{exercise.name}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge tone="info">{MUSCLE_GROUP_LABELS[exercise.muscle_group]}</Badge>
              <Badge>{EQUIPMENT_LABELS[exercise.equipment]}</Badge>
              <Badge tone="success">{EXERCISE_TYPE_LABELS[exercise.exercise_type]}</Badge>
              {exercise.working_weight_kg != null && <Badge>Peso de trabajo: {formatWeight(exercise.working_weight_kg)}</Badge>}
            </div>
            {exercise.secondary_muscles.length > 0 && (
              <p className="mt-1 truncate text-sm text-ink-muted">
                Secundarios: {exercise.secondary_muscles.map((muscle) => MUSCLE_GROUP_LABELS[muscle]).join(', ')}
              </p>
            )}
            {exercise.instructions && <p className="truncate text-sm text-ink-muted">{exercise.instructions}</p>}
          </div>
          <div className="flex flex-wrap gap-1">
            <Link
              to={`/gym/exercises/${exercise.id}/history`}
              aria-label={`Historial de ${exercise.name}`}
              className="inline-flex items-center rounded-xl border border-line-strong bg-surface-raised px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              Historial
            </Link>
            <Button size="sm" variant="secondary" onClick={() => onEdit(exercise)}>
              Editar
            </Button>
            <ConfirmButton onConfirm={() => onDelete(exercise)} aria-label={`Eliminar ${exercise.name}`}>
              Eliminar
            </ConfirmButton>
          </div>
        </li>
      ))}
    </ul>
  )
}
