import { useId, useState } from 'react'
import { Button } from '@/shared/ui'
import type { Exercise } from '../../api/types'
import { ExerciseThumbnail } from '../exercises/ExerciseThumbnail'
import { ExerciseAnimation } from './ExerciseAnimation'

/** Thumbnail of an exercise and, on demand, its animation. Nothing when it has no images. */
export function AnimationDisclosure({ exercise }: { exercise: Exercise | undefined }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  if (!exercise || (!exercise.image_url && !exercise.catalog_images)) return null
  // Exercises without movement (e.g. planks) have a picture instead of an animation.
  const subject = exercise.catalog_images?.animation_url ? 'animación' : 'imagen'

  return (
    <div className="mb-3 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <ExerciseThumbnail exercise={exercise} size={56} />
        {exercise.catalog_images && (
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? `Ocultar ${subject}` : `Ver ${subject}`}
          </Button>
        )}
      </div>
      <div id={panelId} hidden={!open}>
        {open && <ExerciseAnimation images={exercise.catalog_images} name={exercise.name} />}
      </div>
    </div>
  )
}
