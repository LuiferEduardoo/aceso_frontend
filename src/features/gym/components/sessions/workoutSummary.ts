import type { WorkoutSession } from '../../api/types'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** One line with what was done in a workout, from its completed sets only. */
export function summarizeWorkout(session: Pick<WorkoutSession, 'exercises'>): string {
  const doneByExercise = session.exercises.map((item) => item.sets.filter((set) => set.completed)).filter((sets) => sets.length > 0)
  const sets = doneByExercise.flat()
  if (sets.length === 0) return 'Cada entrenamiento cuenta. ¡Sigue así!'

  const parts = [plural(doneByExercise.length, 'ejercicio', 'ejercicios'), plural(sets.length, 'serie', 'series')]
  const volume = sets.reduce((total, set) => total + (set.reps ?? 0) * ((set.weight_kg ?? 0) + (set.added_weight_kg ?? 0)), 0)
  if (volume > 0) parts.push(`${Number(volume.toFixed(1))} kg levantados`)
  return `${parts.join(' · ')}. ¡Buen trabajo!`
}
