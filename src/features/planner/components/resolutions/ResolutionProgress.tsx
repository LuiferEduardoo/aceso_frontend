import { useId, useState, type FormEvent } from 'react'
import { parseNumberInput } from '@/shared/lib/forms'
import { Button } from '@/shared/ui'
import { controlClass } from '@/shared/ui/Field'
import type { Resolution } from '../../api/types'

const formatAmount = (value: number) => String(Number(value.toFixed(2)))

interface ResolutionProgressProps {
  resolution: Resolution
  target: number
  /** Without it the progress is read-only. */
  onSave?: (value: number) => void
  pending: boolean
}

export function ResolutionProgress({ resolution, target, onSave, pending }: ResolutionProgressProps) {
  const current = resolution.current_value
  const percent = Math.min(100, Math.max(0, Math.round((current / target) * 100)))
  const amount = `${formatAmount(current)} de ${formatAmount(target)}${resolution.unit ? ` ${resolution.unit}` : ''}`

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="min-w-0 break-words text-ink-soft">{amount}</span>
        <span className="font-semibold text-ink">{percent} %</span>
      </div>
      <div
        role="progressbar"
        aria-label={`Progreso de ${resolution.title}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${amount}, ${percent} %`}
        className="h-2.5 overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>
      {/* Keyed on the saved value so the field follows changes made elsewhere. */}
      {onSave && <ProgressForm key={current} title={resolution.title} current={current} pending={pending} onSave={onSave} />}
    </div>
  )
}

interface ProgressFormProps {
  title: string
  current: number
  pending: boolean
  onSave: (value: number) => void
}

function ProgressForm({ title, current, pending, onSave }: ProgressFormProps) {
  const [text, setText] = useState(String(current))
  const [invalid, setInvalid] = useState(false)
  const id = useId()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = parseNumberInput(text)
    if (value === undefined || !Number.isFinite(value) || value < 0) {
      setInvalid(true)
      return
    }
    if (value !== current) onSave(value)
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium text-ink-soft">
        Llevo
      </label>
      <span className="w-24">
        <input
          id={id}
          inputMode="decimal"
          aria-label={`Avance de ${title}`}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          className={controlClass}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setInvalid(false)
          }}
        />
      </span>
      <Button type="submit" size="sm" variant="secondary" loading={pending}>
        Actualizar avance
      </Button>
      {invalid && (
        <p id={`${id}-error`} role="alert" className="basis-full text-xs text-danger-ink">
          Introduce un número igual o mayor que 0
        </p>
      )}
    </form>
  )
}
