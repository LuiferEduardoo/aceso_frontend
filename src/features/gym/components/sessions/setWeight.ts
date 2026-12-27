import { formatWeight } from '@/shared/lib/format'
import type { ExerciseSet } from '../../api/types'

/** Main weight plus the extra load of bodyweight work, e.g. `60 kg (+10 kg)`. */
export function formatSetWeight({ weight_kg, added_weight_kg }: Pick<ExerciseSet, 'weight_kg' | 'added_weight_kg'>): string {
  if (added_weight_kg == null) return formatWeight(weight_kg)
  return `${formatWeight(weight_kg)} (+${formatWeight(added_weight_kg)})`
}
