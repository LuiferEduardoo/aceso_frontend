import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'
import type { ExerciseSet, WorkoutSession } from './api/types'
import { summarizeWorkout } from './components/sessions/workoutSummary'

const TITLE = '¡Entrenamiento completado!'

const makeSet = (id: number, overrides: Partial<ExerciseSet> = {}): ExerciseSet => ({
  id,
  set_number: id,
  reps: 10,
  weight_kg: 20,
  added_weight_kg: null,
  duration_s: null,
  distance_m: null,
  rpe: null,
  completed: true,
  notes: null,
  intervals: [],
  ...overrides,
})

const session: WorkoutSession = {
  id: 3,
  scheduled_date: '2026-10-09',
  status: 'planned',
  routine_id: null,
  started_at: '2026-10-09T10:00:00Z',
  finished_at: null,
  notes: null,
  created_at: '2026-10-01T10:00:00Z',
  exercises: [
    { id: 30, exercise_id: 7, position: 1, notes: null, sets: [makeSet(1), makeSet(2, { weight_kg: 22.5 }), makeSet(3, { completed: false })] },
    { id: 31, exercise_id: 8, position: 2, notes: null, sets: [makeSet(4, { reps: null, weight_kg: null, duration_s: 60 })] },
    { id: 32, exercise_id: 9, position: 3, notes: null, sets: [makeSet(5, { completed: false })] },
  ],
}

function mockSession(initial: WorkoutSession, { fail = false } = {}) {
  let current = initial
  const patches: unknown[] = []
  server.use(
    http.get(apiUrl('/gym/exercises'), () => HttpResponse.json([])),
    http.get(apiUrl('/gym/sessions/3'), () => HttpResponse.json(current)),
    http.get(apiUrl('/gym/sessions/3/weight-suggestions'), () => HttpResponse.json([])),
    http.patch(apiUrl('/gym/sessions/3'), async ({ request }) => {
      const body = (await request.json()) as Partial<WorkoutSession>
      patches.push(body)
      if (fail) return HttpResponse.json({ detail: 'Boom' }, { status: 500 })
      current = { ...current, ...body }
      return HttpResponse.json(current)
    }),
  )
  return patches
}

const open = () => renderApp({ route: '/gym/sessions/3' })

describe('finishing a workout', () => {
  it('celebrates with a summary of what was completed', async () => {
    mockSession(session)
    const { user } = open()
    const finish = await screen.findByRole('button', { name: 'Finalizar' })
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument()

    await user.click(finish)
    expect(await screen.findByText(TITLE)).toBeInTheDocument()
    expect(screen.getByText('2 ejercicios · 3 series · 425 kg levantados. ¡Buen trabajo!')).toBeInTheDocument()
  })

  it('celebrates when the status is changed to completed, but not on later edits', async () => {
    const patches = mockSession(session)
    const first = open()
    await first.user.selectOptions(await screen.findByLabelText('Estado'), 'completed')
    await first.user.click(screen.getByRole('button', { name: 'Guardar detalles' }))
    expect(await screen.findByText(TITLE)).toBeInTheDocument()
    first.unmount()

    const second = open()
    await second.user.type((await screen.findAllByLabelText('Notas'))[0] as HTMLElement, 'Bien')
    await second.user.click(screen.getByRole('button', { name: 'Guardar detalles' }))
    await waitFor(() => expect(patches).toHaveLength(2))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar detalles' })).toBeDisabled())
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument()
  })

  it('does not celebrate starting, skipping or a failure', async () => {
    const patches = mockSession({ ...session, started_at: null })
    const { user, unmount } = open()
    await user.click(await screen.findByRole('button', { name: 'Iniciar' }))
    expect(await screen.findByRole('button', { name: 'Finalizar' })).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Estado'), 'skipped')
    await user.click(screen.getByRole('button', { name: 'Guardar detalles' }))
    await waitFor(() => expect(patches).toHaveLength(2))
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument()
    unmount()

    mockSession(session, { fail: true })
    const failing = open()
    await failing.user.click(await screen.findByRole('button', { name: 'Finalizar' }))
    expect(await screen.findByText('Boom')).toBeInTheDocument()
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument()
  })
})

describe('summarizeWorkout', () => {
  const withSets = (...sets: ExerciseSet[]) => ({ exercises: [{ ...session.exercises[0]!, sets }] })

  it('adapts to what was done', () => {
    expect(summarizeWorkout(withSets(makeSet(1, { completed: false })))).toBe('Cada entrenamiento cuenta. ¡Sigue así!')
    expect(summarizeWorkout(withSets(makeSet(1, { weight_kg: null })))).toBe('1 ejercicio · 1 serie. ¡Buen trabajo!')
    expect(summarizeWorkout(withSets(makeSet(1, { weight_kg: null, added_weight_kg: 5.25 })))).toContain('52.5 kg levantados')
  })
})
