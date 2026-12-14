import { useState, type ChangeEvent } from 'react'
import { BlobImage, Button, ErrorMessage } from '@/shared/ui'
import { PHOTO_TYPES, type Exercise } from '../../api/types'
import { useExercisePhoto, useRemoveExercisePhoto, useUploadExercisePhoto } from '../../hooks/useExercises'
import { validatePhoto } from './photoValidation'

/** Container: preview, upload and removal of an exercise photo. */
export function ExercisePhotoManager({ exercise }: { exercise: Exercise }) {
  const photo = useExercisePhoto(exercise)
  const upload = useUploadExercisePhoto()
  const remove = useRemoveExercisePhoto()
  const [localError, setLocalError] = useState<string | null>(null)

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const problem = validatePhoto(file)
    setLocalError(problem)
    if (!problem) upload.mutate({ id: exercise.id, file })
  }

  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <p className="text-sm font-medium">Foto</p>
      {exercise.image_url && photo.data ? (
        <BlobImage blob={photo.data} alt={`Foto de ${exercise.name}`} className="max-h-48 w-fit rounded-xl object-contain" />
      ) : (
        <p className="text-sm text-ink-muted">Aún no hay foto.</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-xl border border-line-strong bg-surface-raised px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-surface-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          {upload.isPending ? 'Subiendo…' : exercise.image_url ? 'Reemplazar foto' : 'Subir foto'}
          <input type="file" accept={PHOTO_TYPES.join(',')} className="sr-only" onChange={onFile} />
        </label>
        {exercise.image_url && (
          <Button size="sm" variant="ghost" loading={remove.isPending} onClick={() => remove.mutate(exercise.id)}>
            Quitar foto
          </Button>
        )}
      </div>
      {localError && <p role="alert" className="text-xs text-danger-ink">{localError}</p>}
      <ErrorMessage error={upload.error ?? remove.error ?? photo.error} />
    </div>
  )
}
