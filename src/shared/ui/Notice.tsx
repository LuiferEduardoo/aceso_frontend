import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

const toneClass = {
  success: 'border-brand-line bg-brand-soft text-brand-ink',
  warning: 'border-warning-ink/25 bg-warning-soft text-warning-ink',
  error: 'border-danger-line bg-danger-soft text-danger-ink',
} as const

interface NoticeProps {
  children: ReactNode
  tone?: keyof typeof toneClass
  className?: string
}

export function Notice({ children, tone = 'success', className }: NoticeProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('rounded-xl border px-3.5 py-2.5 text-sm font-medium', toneClass[tone], className)}
    >
      {children}
    </div>
  )
}
