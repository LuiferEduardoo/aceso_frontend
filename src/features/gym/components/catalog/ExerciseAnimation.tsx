import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { prefersReducedMotion } from '@/shared/ui/celebration'
import type { CatalogImages } from '../../api/types'
import { CatalogImage } from './CatalogImage'
import { ImagePlaceholder } from './ImagePlaceholder'

interface ExerciseAnimationProps {
  images: CatalogImages | null
  name: string
  className?: string
}

const imageClass = 'size-full object-contain'

/**
 * The animation of a catalog exercise with a play/pause control. It starts paused, on the still
 * card image, when the user prefers reduced motion.
 */
export function ExerciseAnimation({ images, name, className }: ExerciseAnimationProps) {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [broken, setBroken] = useState(false)
  const animation = broken ? null : images?.animation_url

  const picture = (path: string | null | undefined) => (
    <CatalogImage
      key={path}
      path={path}
      alt={`Ilustración de ${name}`}
      className={imageClass}
      fallback={<ImagePlaceholder className="size-full" />}
    />
  )

  return (
    <div
      className={cn(
        'relative aspect-square w-full overflow-hidden rounded-2xl bg-illustration p-3',
        className ?? 'max-w-sm',
      )}
    >
      {animation && playing ? (
        <CatalogImage
          path={animation}
          alt={`Animación de ${name}`}
          className={imageClass}
          onError={() => setBroken(true)}
          fallback={null}
        />
      ) : (
        picture(images?.animation_url ? images.card_url : (images?.still_url ?? images?.card_url))
      )}
      {animation && (
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          aria-label={playing ? 'Pausar animación' : 'Reproducir animación'}
          className={cn(
            'absolute flex size-11 items-center justify-center rounded-full bg-brand text-on-brand shadow-lift transition-colors hover:bg-brand-hover',
            playing ? 'right-3 bottom-3' : 'top-1/2 left-1/2 size-14 -translate-1/2',
          )}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-6">
            <path d={playing ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5l11 7-11 7z'} />
          </svg>
        </button>
      )}
    </div>
  )
}
