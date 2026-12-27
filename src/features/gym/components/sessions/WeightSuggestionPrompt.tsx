import { useId } from 'react'
import { formatWeight } from '@/shared/lib/format'
import { Button } from '@/shared/ui'
import type { WeightSuggestion } from '../../api/types'

interface WeightSuggestionPromptProps {
  suggestion: WeightSuggestion
  pending: boolean
  onAccept: () => void
  onDecline: () => void
}

export function WeightSuggestionPrompt({ suggestion, pending, onAccept, onDecline }: WeightSuggestionPromptProps) {
  const titleId = useId()
  const current = suggestion.current_weight_kg
  const suggested = formatWeight(suggestion.suggested_weight_kg)

  return (
    <div
      role="group"
      aria-labelledby={titleId}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-line bg-brand-soft px-4 py-3 text-sm text-ink"
    >
      <div role="status" className="min-w-0 flex-1 basis-60">
        <p id={titleId} className="font-semibold text-brand-ink">
          {current === null ? '¿Guardar un peso inicial en la rutina?' : '¿Actualizar el peso en la rutina?'}
        </p>
        <p className="mt-0.5">
          {current === null ? (
            <>
              La rutina aún no tiene peso para este ejercicio. Peso sugerido: <strong>{suggested}</strong>.
            </>
          ) : (
            <>
              Peso actual: <strong>{formatWeight(current)}</strong>. Peso sugerido: <strong>{suggested}</strong>.
            </>
          )}
        </p>
        <p className="mt-0.5 text-ink-soft">
          Completaste al menos 2 series con ese peso o más. Se usará la próxima vez que apliques la rutina; esta sesión no cambia.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" loading={pending} onClick={onAccept}>
          {current === null ? `Guardar ${suggested}` : `Actualizar a ${suggested}`}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={onDecline}>
          Ahora no
        </Button>
      </div>
    </div>
  )
}
