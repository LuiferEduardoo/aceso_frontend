import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button, Card, ConfirmButton } from '@/shared/ui'
import type { ExerciseSet, SessionExercise } from '../../api/types'
import { SetTable } from './SetTable'

interface SessionExerciseCardProps {
  item: SessionExercise
  name: string
  /** Pictures of the exercise, rendered first. */
  media?: ReactNode
  /** Rendered above the sets, e.g. the weight suggestion prompt. */
  notice?: ReactNode
  onAddSet: () => void
  onToggleSet: (set: ExerciseSet, completed: boolean) => void
  onEditSet: (set: ExerciseSet) => void
  onDeleteSet: (set: ExerciseSet) => void
  onRemove: () => void
}

export function SessionExerciseCard({
  item,
  name,
  media,
  notice,
  onAddSet,
  onToggleSet,
  onEditSet,
  onDeleteSet,
  onRemove,
}: SessionExerciseCardProps) {
  return (
    <Card
      title={name}
      actions={
        <>
          <Link
            to={`/gym/exercises/${item.exercise_id}/history`}
            aria-label={`Historial de ${name}`}
            className="inline-flex items-center rounded-xl border border-line-strong bg-surface-raised px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            Historial
          </Link>
          <Button size="sm" onClick={onAddSet}>
            Añadir serie
          </Button>
          <ConfirmButton onConfirm={onRemove}>Quitar ejercicio</ConfirmButton>
        </>
      }
    >
      {media}
      {item.notes && <p className="mb-2 text-sm text-ink-muted">{item.notes}</p>}
      {notice}
      {item.sets.length === 0 ? (
        <p className="text-sm text-ink-muted">Aún no hay series registradas.</p>
      ) : (
        <SetTable sets={item.sets} onToggleCompleted={onToggleSet} onEdit={onEditSet} onDelete={onDeleteSet} />
      )}
    </Card>
  )
}
