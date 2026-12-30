import { cn } from '@/shared/lib/cn'

/** Fills the space of a missing image; decorative, the exercise name is always next to it. */
export function ImagePlaceholder({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex items-center justify-center text-ink-faint', className)}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-10"
      >
        <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
      </svg>
    </div>
  )
}
