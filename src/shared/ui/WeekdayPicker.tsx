import { WEEKDAY_LABELS } from '@/shared/lib/dates'
import { Checkbox } from './Checkbox'

interface WeekdayPickerProps {
  label?: string
  /** Backend weekdays: 0 = Monday .. 6 = Sunday. */
  value: number[]
  onChange: (value: number[]) => void
  error?: string
  hint?: string
}

export function WeekdayPicker({ label = 'Días', value, onChange, error, hint }: WeekdayPickerProps) {
  const toggle = (day: number, checked: boolean) =>
    onChange(checked ? [...value, day].sort((a, b) => a - b) : value.filter((d) => d !== day))

  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-medium text-ink-soft">{label}</legend>
      <div className="flex flex-wrap gap-3">
        {WEEKDAY_LABELS.map((name, day) => (
          <Checkbox key={name} label={name} checked={value.includes(day)} onChange={(e) => toggle(day, e.target.checked)} />
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-danger-ink">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-ink-muted">{hint}</p>
      )}
    </fieldset>
  )
}
