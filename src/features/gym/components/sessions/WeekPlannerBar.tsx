import { formatWeekRange } from '@/shared/lib/dates'
import { Button } from '@/shared/ui'
import type { WeekSource } from '../../api/types'

interface WeekPlannerBarProps {
  /** ISO date of the target week's Monday. */
  weekStart: string
  canGoBack: boolean
  /** Source being applied right now, if any. */
  pendingSource: WeekSource | null
  onPrevious: () => void
  onNext: () => void
  onAdd: (source: WeekSource) => void
}

/** Presentational bar to pick a week and fill it with sessions in one click. */
export function WeekPlannerBar({ weekStart, canGoBack, pendingSource, onPrevious, onNext, onAdd }: WeekPlannerBarProps) {
  const pending = pendingSource !== null
  return (
    <div
      role="group"
      aria-label="Planificar una semana"
      className="flex flex-col gap-2 rounded-2xl border border-line bg-surface-muted/50 p-3 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex items-center justify-between gap-2 lg:justify-start">
        <Button size="sm" variant="secondary" aria-label="Semana anterior" disabled={!canGoBack || pending} onClick={onPrevious}>
          ←
        </Button>
        <span aria-live="polite" className="text-balance text-center text-sm font-semibold lg:min-w-60">
          Semana del {formatWeekRange(weekStart)}
        </span>
        <Button size="sm" variant="secondary" aria-label="Semana siguiente" disabled={pending} onClick={onNext}>
          →
        </Button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="sm" className="sm:flex-1 lg:flex-none" disabled={pending} loading={pendingSource === 'routines'} onClick={() => onAdd('routines')}>
          Agregar semana
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="sm:flex-1 lg:flex-none"
          disabled={pending}
          loading={pendingSource === 'previous_week'}
          onClick={() => onAdd('previous_week')}
        >
          Copiar semana anterior
        </Button>
      </div>
    </div>
  )
}
