import { useState } from 'react'
import { Button, ErrorMessage } from '@/shared/ui'
import type { Exercise } from '../../api/types'
import { useUpdateExercise } from '../../hooks/useExercises'
import { CatalogPicker } from './CatalogPicker'
import { ExerciseAnimation } from './ExerciseAnimation'

/** Container: links an existing exercise to a catalog animation, changes it or removes it. */
export function CatalogLinkManager({ exercise }: { exercise: Exercise }) {
  const update = useUpdateExercise()
  const [picking, setPicking] = useState(false)

  const link = (catalogId: string | null) =>
    update.mutate({ id: exercise.id, body: { catalog_id: catalogId } }, { onSuccess: () => setPicking(false) })

  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <p className="text-sm font-medium">Animación</p>
      {exercise.catalog_images ? (
        <ExerciseAnimation
          key={exercise.catalog_id}
          images={exercise.catalog_images}
          name={exercise.name}
          className="max-w-60"
        />
      ) : (
        <p className="text-sm text-ink-muted">
          {exercise.catalog_id
            ? 'El ejercicio enlazado no tiene imágenes.'
            : 'Elige una del catálogo. Solo se añaden las imágenes: tus datos y tu historial no cambian.'}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" aria-expanded={picking} onClick={() => setPicking((value) => !value)}>
          {picking ? 'Cerrar catálogo' : exercise.catalog_id ? 'Cambiar animación' : 'Elegir animación'}
        </Button>
        {exercise.catalog_id && (
          <Button size="sm" variant="ghost" disabled={update.isPending} onClick={() => link(null)}>
            Quitar animación
          </Button>
        )}
      </div>
      <ErrorMessage error={update.error} title="No se pudo cambiar la animación" />
      {picking && (
        <CatalogPicker
          initialText={exercise.name}
          currentId={exercise.catalog_id}
          disabled={update.isPending}
          onPick={(item) => link(item.id)}
        />
      )}
    </div>
  )
}
