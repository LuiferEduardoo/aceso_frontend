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
  // The prompt is gone once accepted or declined, so remember what it was about.
  const [lastTarget, setLastTarget] = useState<WeightSuggestion['target']>('routine')
  const outdated = accept.error instanceof ApiError && accept.error.status === 422

  // The pressed button disappears with the prompt: keep keyboard focus on this card.
  const keepFocus = () => regionRef.current?.focus()

  const decline = (declined: WeightSuggestion) => {
    rememberDeclined(declined)
    setDeclinedWeights((weights) => [...weights, declined.suggested_weight_kg])
    setLastTarget(declined.target)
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
        <Notice tone="warning">La sugerencia anterior ya no aplica: las series o el peso guardado cambiaron. No se modificó nada.</Notice>
      ) : (
        <ErrorMessage error={accept.error} title="No se pudo actualizar el peso" />
      )}
      {!visible && accept.isSuccess && (
        <Notice>
          {accept.data.target === 'routine' ? 'Rutina actualizada: el peso de este ejercicio ahora es' : 'Ejercicio actualizado: su peso de trabajo ahora es'}{' '}
          {formatWeight(accept.data.target_weight_kg)}.
        </Notice>
      )}
      {!visible && declinedWeights.length > 0 && !accept.isSuccess && (
        <p role="status" className="text-sm text-ink-muted">
          {lastTarget === 'routine' ? 'Se mantiene el peso de la rutina.' : 'Se mantiene el peso del ejercicio.'}
        </p>
      )}
    </div>
  )
}
