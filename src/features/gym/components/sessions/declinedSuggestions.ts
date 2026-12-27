import type { WeightSuggestion } from '../../api/types'

type SuggestionId = Pick<WeightSuggestion, 'session_exercise_id' | 'suggested_weight_kg'>

/** The weight is part of the key, so declining 62.5 kg still lets a later 65 kg through. */
function storageKey({ session_exercise_id, suggested_weight_kg }: SuggestionId): string {
  return `aceso.gym.declined-weight:${session_exercise_id}:${suggested_weight_kg}`
}

/** The backend does not store declines. Storage may be blocked; then they last while the card is mounted. */
export function isDeclined(suggestion: SuggestionId): boolean {
  try {
    return window.localStorage.getItem(storageKey(suggestion)) !== null
  } catch {
    return false
  }
}

export function rememberDeclined(suggestion: SuggestionId): void {
  try {
    window.localStorage.setItem(storageKey(suggestion), '1')
  } catch {
    // Nothing to do: the caller also keeps the decision in memory.
  }
}
