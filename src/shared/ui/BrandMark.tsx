import type { Ref } from 'react'
import { cn } from '@/shared/lib/cn'

interface BrandMarkProps {
  /** Size and corner radius of the tile (e.g. `size-9 rounded-xl`). */
  className?: string
  /** Draws the leaf strokes in (CSS, motion-guarded). */
  drawIn?: boolean
  ref?: Ref<HTMLSpanElement>
}

/**
 * Aceso logo: sage rounded tile with a white leaf. Decorative; pair it with a visible
 * "Aceso" wordmark or an accessible label elsewhere. The leaf keeps the same proportion of the
 * tile at every size, so tiles of different sizes line up when one morphs into another.
 */
export function BrandMark({ className, drawIn = false, ref }: BrandMarkProps) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center bg-brand text-on-brand shadow-soft', className)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[56%]"
        data-draw={drawIn ? '' : undefined}
      >
        <path
          className="brand-leaf"
          pathLength={1}
          d="M12 20c-4-2.2-6.5-5.4-6.5-9A6.5 6.5 0 0 1 12 4.5c0 3.6 2.7 5.6 6.5 5.6 0 4.6-2.7 8-6.5 9.9z"
        />
        <path className="brand-vein" pathLength={1} d="M12 20c0-4.5 1.3-7.3 4.5-10" />
      </svg>
    </span>
  )
}
