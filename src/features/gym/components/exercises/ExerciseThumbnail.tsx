import { BlobImage } from '@/shared/ui'
import type { Exercise } from '../../api/types'
import { useExercisePhoto } from '../../hooks/useExercises'
import { CatalogImage } from '../catalog/CatalogImage'

/** Container: the user's own photo, else the catalog picture, else the initial of the name. */
export function ExerciseThumbnail({ exercise, size = 48 }: { exercise: Exercise; size?: number }) {
  const photo = useExercisePhoto(exercise)
  const style = { width: size, height: size }
  const initial = (
    <div
      style={style}
      className="flex shrink-0 items-center justify-center rounded-xl bg-surface-muted text-xs text-ink-faint"
    >
      {exercise.name.charAt(0).toUpperCase()}
    </div>
  )
  // While the photo loads keep the initial, so the catalog picture does not flash before it.
  if (exercise.image_url && photo.isPending) return initial
  if (!exercise.image_url || !photo.data) {
    return (
      <CatalogImage
        path={exercise.catalog_images?.thumb_url}
        alt={`Ilustración de ${exercise.name}`}
        loading="lazy"
        style={style}
        className="shrink-0 rounded-xl bg-illustration object-contain p-0.5"
        fallback={initial}
      />
    )
  }
  return <BlobImage blob={photo.data} alt={`Foto de ${exercise.name}`} style={style} className="shrink-0 rounded-xl object-cover" />
}
