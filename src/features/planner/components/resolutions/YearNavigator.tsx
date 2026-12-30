import { Button } from '@/shared/ui'

interface YearNavigatorProps {
  year: number
  min: number
  max: number
  onChange: (year: number) => void
}

export function YearNavigator({ year, min, max, onChange }: YearNavigatorProps) {
  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="secondary" disabled={year <= min} onClick={() => onChange(year - 1)} aria-label="Año anterior">
        ←
      </Button>
      <span className="min-w-14 text-center font-bold" aria-live="polite">
        {year}
      </span>
      <Button size="sm" variant="secondary" disabled={year >= max} onClick={() => onChange(year + 1)} aria-label="Año siguiente">
        →
      </Button>
    </div>
  )
}
