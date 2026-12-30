import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import { cn } from '@/shared/lib/cn'

/** A link that looks like a secondary button. */
export function ButtonLink({ size = 'md', className, ...props }: ComponentProps<typeof Link> & { size?: 'sm' | 'md' }) {
  return (
    <Link
      className={cn(
        'inline-flex items-center justify-center rounded-xl border border-line-strong bg-surface-raised text-sm font-semibold text-ink transition-colors hover:bg-surface-muted',
        size === 'sm' ? 'px-3 py-1.5' : 'px-4.5 py-2.5',
        className,
      )}
      {...props}
    />
  )
}
