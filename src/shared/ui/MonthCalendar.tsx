import { format, isSameMonth, isToday } from 'date-fns'
import { es } from 'date-fns/locale/es'
import type { ReactNode } from 'react'
import { toIsoDate } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/cn'

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

interface MonthCalendarProps {
  month: Date
  days: Date[]
  renderDay: (isoDate: string) => ReactNode
  onDayClick?: (isoDate: string) => void
  /** Accessible name of each day button, describing what clicking it does. */
  dayLabel?: (day: Date) => string
}

const defaultDayLabel = (day: Date) => format(day, "EEEE d 'de' MMMM", { locale: es })

/** Presentational month grid; the content of each day is supplied by the caller. */
export function MonthCalendar({ month, days, renderDay, onDayClick, dayLabel = defaultDayLabel }: MonthCalendarProps) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[42rem] grid-cols-7 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        {WEEKDAYS.map((day) => (
          <div key={day} className="bg-surface-muted px-2 py-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
            {day}
          </div>
        ))}
        {days.map((day) => {
          const iso = toIsoDate(day)
          return (
            <div
              key={iso}
              className={cn(
                'min-h-24 p-1.5',
                isSameMonth(day, month) ? 'bg-surface-raised' : 'bg-surface text-ink-faint',
              )}
            >
              <button
                type="button"
                onClick={() => onDayClick?.(iso)}
                aria-label={dayLabel(day)}
                className={cn(
                  'mb-1 flex size-6 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                  isToday(day) ? 'bg-brand text-on-brand hover:bg-brand-hover' : 'hover:bg-surface-muted',
                )}
              >
                {format(day, 'd')}
              </button>
              <div className="flex flex-col gap-1">{renderDay(iso)}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
