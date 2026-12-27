import { useRef, useState } from 'react'
import { ApiError } from '@/shared/api/errors'
import { formatWeight } from '@/shared/lib/format'
import { ErrorMessage, Notice } from '@/shared/ui'
import type { WeightSuggestion } from '../../api/types'
import { useAcceptWeightSuggestion } from '../../hooks/useSessions'
import { isDeclined, rememberDeclined } from './declinedSuggestions'
import { WeightSuggestionPrompt } from './WeightSuggestionPrompt'

interface WeightSuggestionContainerProps {
  sessionId: number
  sessionExerciseId: number
  suggestion: WeightSuggestion | undefined
}

/** Stays mounted without a suggestion so the outcome is still visible once the prompt goes away. */
export function WeightSuggestionContainer({ sessionId, sessionExerciseId, suggestion }: WeightSuggestionContainerProps) {
  const accept = useAcceptWeightSuggestion(sessionId)
  const [declinedWeights, setDeclinedWeights] = useState<number[]>([])
  const regionRef = useRef<HTMLDivElement>(null)

  const visible =
    suggestion && !declinedWeights.includes(suggestion.suggested_weight_kg) && !isDeclined(suggestion) ? suggestion : undefined
  const outdated = accept.error instanceof ApiError && accept.error.status === 422

  // The pressed button disappears with the prompt: keep keyboard focus on this card.
  const keepFocus = () => regionRef.current?.focus()

  const decline = (declined: WeightSuggestion) => {
    rememberDeclined(declined)
    setDeclinedWeights((weights) => [...weights, declined.suggested_weight_kg])
    accept.reset()
    keepFocus()
  }

  return (
    <div ref={regionRef} tabIndex={-1} className="flex flex-col gap-2 rounded-xl not-empty:mb-4">
      {visible && (
        <WeightSuggestionPrompt
          suggestion={visible}
          pending={accept.isPending}
          onAccept={() => accept.mutate(sessionExerciseId, { onSettled: keepFocus })}
          onDecline={() => decline(visible)}
        />
      )}
      {outdated ? (
        <Notice tone="warning">La sugerencia anterior ya no aplica: las series o la rutina cambiaron. No se modificó la rutina.</Notice>
      ) : (
        <ErrorMessage error={accept.error} title="No se pudo actualizar la rutina" />
      )}
      {!visible && accept.isSuccess && (
        <Notice>Rutina actualizada: el peso de este ejercicio ahora es {formatWeight(accept.data.target_weight_kg)}.</Notice>
      )}
      {!visible && declinedWeights.length > 0 && !accept.isSuccess && (
        <p role="status" className="text-sm text-ink-muted">
          Se mantiene el peso de la rutina.
        </p>
      )}
    </div>
  )
}
