import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'
import type { ExerciseSet, WeightSuggestion, WorkoutSession } from './api/types'

const exercise = {
  id: 7,
  name: 'Back squat',
  muscle_group: 'quadriceps',
  secondary_muscles: [],
  equipment: 'barbell',
  exercise_type: 'compound',
  instructions: null,
  image_url: null,
  working_weight_kg: null,
  catalog_id: null,
  catalog_images: null,
  created_at: '2026-10-01T10:00:00Z',
}

function makeSet(id: number, overrides: Partial<ExerciseSet> = {}): ExerciseSet {
  return {
    id,
    set_number: id,
    reps: 5,
    weight_kg: 61.25,
    added_weight_kg: null,
    duration_s: null,
    distance_m: null,
    rpe: null,
    completed: false,
    notes: null,
    intervals: [],
    ...overrides,
  }
}

const suggestion: WeightSuggestion = {
  session_exercise_id: 30,
  exercise_id: 7,
  target: 'routine',
  current_weight_kg: 60,
  suggested_weight_kg: 61.25,
}

/** Stateful backend: tests change `state` to simulate what the next request returns. */
function mockSession({ suggestions = [], routineId = 4 }: { suggestions?: WeightSuggestion[]; routineId?: number | null } = {}) {
  const session: WorkoutSession = {
    id: 3,
    scheduled_date: '2026-10-09',
    status: 'planned',
    routine_id: routineId,
    started_at: null,
    finished_at: null,
    notes: null,
    created_at: '2026-10-01T10:00:00Z',
    exercises: [{ id: 30, exercise_id: 7, position: 1, notes: null, sets: [makeSet(1), makeSet(2)] }],
  }
  const state = { session, suggestions, suggestionCalls: 0, accepted: 0, patches: [] as unknown[] }
  server.use(
    http.get(apiUrl('/gym/exercises'), () => HttpResponse.json([exercise])),
    http.get(apiUrl('/gym/sessions/3'), () => HttpResponse.json(state.session)),
    http.get(apiUrl('/gym/sessions/3/weight-suggestions'), () => {
      state.suggestionCalls += 1
      return HttpResponse.json(state.suggestions)
    }),
    http.patch(apiUrl('/gym/sets/:id'), async ({ params, request }) => {
      const body = (await request.json()) as Partial<ExerciseSet>
      state.patches.push({ id: Number(params.id), ...body })
      const sets = state.session.exercises[0].sets
      const index = sets.findIndex((s) => s.id === Number(params.id))
      sets[index] = { ...sets[index], ...body }
      return HttpResponse.json(sets[index])
    }),
    http.post(apiUrl('/gym/session-exercises/30/weight-suggestion/accept'), () => {
      state.accepted += 1
      const [accepted] = state.suggestions
      state.suggestions = []
      return HttpResponse.json({
        session_exercise_id: accepted.session_exercise_id,
        exercise_id: accepted.exercise_id,
        target: accepted.target,
        target_weight_kg: accepted.suggested_weight_kg,
      })
    }),
  )
  return state
}

const open = () => renderApp({ route: '/gym/sessions/3' })
const findPrompt = () => screen.findByRole('group', { name: '¿Actualizar el peso en la rutina?' })
const queryPrompt = () => screen.queryByRole('group', { name: /en la rutina\?/ })

describe('weight suggestions', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows both weights and updates the routine when accepted', async () => {
    const state = mockSession({ suggestions: [suggestion] })
    const { user } = open()

    const prompt = await findPrompt()
    expect(prompt).toHaveTextContent('Peso actual: 60 kg')
    expect(prompt).toHaveTextContent('Peso sugerido: 61.25 kg')
    await user.click(within(prompt).getByRole('button', { name: 'Actualizar a 61.25 kg' }))

    expect(await screen.findByText(/Rutina actualizada: .* 61\.25 kg/)).toBeInTheDocument()
    expect(queryPrompt()).not.toBeInTheDocument()
    expect(state.accepted).toBe(1)
    await waitFor(() => expect(state.suggestionCalls).toBe(2))
  })

  it('disables both actions while the update is pending', async () => {
    mockSession({ suggestions: [suggestion] })
    server.use(
      http.post(apiUrl('/gym/session-exercises/30/weight-suggestion/accept'), async () => {
        await delay('infinite')
      }),
    )
    const { user } = open()

    await user.click(await screen.findByRole('button', { name: 'Actualizar a 61.25 kg' }))
    expect(screen.getByRole('button', { name: 'Actualizar a 61.25 kg' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Ahora no' })).toBeDisabled()
  })

  it('offers an initial weight when the routine has none', async () => {
    mockSession({ suggestions: [{ ...suggestion, current_weight_kg: null }] })
    open()

    const prompt = await screen.findByRole('group', { name: '¿Guardar un peso inicial en la rutina?' })
    expect(prompt).toHaveTextContent('La rutina aún no tiene peso para este ejercicio')
    expect(within(prompt).getByRole('button', { name: 'Guardar 61.25 kg' })).toBeInTheDocument()
  })

  it('remembers a declined weight but asks again for a higher one', async () => {
    const state = mockSession({ suggestions: [suggestion] })
    const first = open()
    await first.user.click(within(await findPrompt()).getByRole('button', { name: 'Ahora no' }))
    expect(queryPrompt()).not.toBeInTheDocument()
    expect(screen.getByText('Se mantiene el peso de la rutina.')).toBeInTheDocument()
    expect(state.accepted).toBe(0)
    first.unmount()

    // A fresh app only knows about the decline through localStorage.
    const second = open()
    await screen.findByRole('checkbox', { name: 'Serie 1 completada' })
    await waitFor(() => expect(state.suggestionCalls).toBe(2))
    expect(queryPrompt()).not.toBeInTheDocument()

    state.suggestions = [{ ...suggestion, suggested_weight_kg: 65 }]
    await second.user.click(screen.getByRole('checkbox', { name: 'Serie 1 completada' }))
    expect(await findPrompt()).toHaveTextContent('Peso sugerido: 65 kg')
  })

  it('can still be declined when storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    mockSession({ suggestions: [suggestion] })
    const { user } = open()

    await user.click(within(await findPrompt()).getByRole('button', { name: 'Ahora no' }))
    expect(queryPrompt()).not.toBeInTheDocument()
  })

  it('refetches and explains when the suggestion no longer applies (422)', async () => {
    const state = mockSession({ suggestions: [suggestion] })
    server.use(
      http.post(apiUrl('/gym/session-exercises/30/weight-suggestion/accept'), () => {
        state.suggestions = []
        return HttpResponse.json({ detail: 'There is no weight suggestion for this exercise' }, { status: 422 })
      }),
    )
    const { user } = open()

    await user.click(await screen.findByRole('button', { name: 'Actualizar a 61.25 kg' }))
    expect(await screen.findByText(/La sugerencia anterior ya no aplica/)).toBeInTheDocument()
    await waitFor(() => expect(queryPrompt()).not.toBeInTheDocument())
    expect(state.suggestionCalls).toBe(2)
  })

  it('keeps the prompt for a retry after other errors', async () => {
    mockSession({ suggestions: [suggestion] })
    server.use(
      http.post(apiUrl('/gym/session-exercises/30/weight-suggestion/accept'), () =>
        HttpResponse.json({ detail: 'Boom' }, { status: 500 }),
      ),
    )
    const { user } = open()

    await user.click(await screen.findByRole('button', { name: 'Actualizar a 61.25 kg' }))
    expect(await screen.findByText('Boom')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar a 61.25 kg' })).toBeEnabled()
  })

  it('asks after completing sets from the table', async () => {
    const state = mockSession()
    const { user } = open()

    await user.click(await screen.findByRole('checkbox', { name: 'Serie 1 completada' }))
    state.suggestions = [suggestion]
    await user.click(screen.getByRole('checkbox', { name: 'Serie 2 completada' }))

    expect(await findPrompt()).toBeInTheDocument()
    expect(state.patches).toEqual([
      { id: 1, completed: true },
      { id: 2, completed: true },
    ])
    expect(screen.getByRole('checkbox', { name: 'Serie 1 completada' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Serie 2 completada' })).toBeChecked()
  })

  it('reverts the check mark when completing a set fails', async () => {
    mockSession()
    server.use(http.patch(apiUrl('/gym/sets/1'), () => HttpResponse.json({ detail: 'Boom' }, { status: 500 })))
    const { user } = open()

    await user.click(await screen.findByRole('checkbox', { name: 'Serie 1 completada' }))
    expect(await screen.findByText('Boom')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Serie 1 completada' })).not.toBeChecked()
  })

  it('refetches suggestions when a set is added, edited or deleted', async () => {
    const state = mockSession()
    server.use(
      http.post(apiUrl('/gym/session-exercises/30/sets'), () => HttpResponse.json(makeSet(3), { status: 201 })),
      http.delete(apiUrl('/gym/sets/1'), () => new HttpResponse(null, { status: 204 })),
    )
    const { user } = open()
    await screen.findByRole('checkbox', { name: 'Serie 1 completada' })
    await waitFor(() => expect(state.suggestionCalls).toBe(1))

    await user.click(screen.getByRole('button', { name: 'Añadir serie' }))
    const adding = screen.getByRole('dialog', { name: 'Añadir serie' })
    await user.type(within(adding).getByLabelText('Repeticiones'), '5')
    await user.click(within(adding).getByRole('button', { name: 'Añadir serie' }))
    await waitFor(() => expect(state.suggestionCalls).toBe(2))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await user.click(screen.getAllByRole('button', { name: 'Editar' })[0])
    await user.click(await screen.findByRole('button', { name: 'Guardar serie' }))
    await waitFor(() => expect(state.suggestionCalls).toBe(3))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const row = screen.getByRole('checkbox', { name: 'Serie 1 completada' }).closest('tr') as HTMLElement
    await user.click(within(row).getByRole('button', { name: 'Eliminar' }))
    await user.click(within(row).getByRole('button', { name: 'Confirmar' }))
    await waitFor(() => expect(state.suggestionCalls).toBe(4))
  })

  describe('in a session without a routine', () => {
    const own: WeightSuggestion = { ...suggestion, target: 'exercise' }

    it('asks after completing two sets and updates the exercise', async () => {
      const state = mockSession({ routineId: null })
      const { user } = open()

      await user.click(await screen.findByRole('checkbox', { name: 'Serie 1 completada' }))
      state.suggestions = [own]
      await user.click(screen.getByRole('checkbox', { name: 'Serie 2 completada' }))

      const prompt = await screen.findByRole('group', { name: '¿Actualizar el peso del ejercicio?' })
      expect(prompt).toHaveTextContent('Peso actual: 60 kg')
      expect(prompt).toHaveTextContent(/series ya planificadas con el peso anterior en sesiones posteriores; esta sesión no cambia/)
      expect(prompt).not.toHaveTextContent(/rutina/i)

      let exerciseCalls = 0
      server.use(
        http.get(apiUrl('/gym/exercises'), () => {
          exerciseCalls += 1
          return HttpResponse.json([exercise])
        }),
      )
      await user.click(within(prompt).getByRole('button', { name: 'Actualizar a 61.25 kg' }))
      expect(await screen.findByText(/Ejercicio actualizado: .* 61\.25 kg/)).toBeInTheDocument()
      expect(state.accepted).toBe(1)
      await waitFor(() => expect(exerciseCalls).toBe(1))
    })

    it('offers a first working weight and can keep things as they are', async () => {
      mockSession({ routineId: null, suggestions: [{ ...own, current_weight_kg: null }] })
      const { user } = open()
      const prompt = await screen.findByRole('group', { name: '¿Guardar un peso inicial para este ejercicio?' })
      expect(prompt).not.toHaveTextContent(/peso anterior/)
      await user.click(within(prompt).getByRole('button', { name: 'Ahora no' }))
      expect(screen.getByText('Se mantiene el peso del ejercicio.')).toBeInTheDocument()
    })
  })

  it('starts the first set from the working weight, but not the following ones', async () => {
    const state = mockSession({ routineId: null })
    state.session.exercises.push({ id: 31, exercise_id: 7, position: 2, notes: null, sets: [] })
    server.use(http.get(apiUrl('/gym/exercises'), () => HttpResponse.json([{ ...exercise, working_weight_kg: 62.5 }])))
    const { user } = open()
    await screen.findAllByRole('link', { name: 'Historial de Back squat' })
    const [withSets, empty] = screen.getAllByRole('button', { name: 'Añadir serie' })

    await user.click(empty as HTMLElement)
    expect(within(screen.getByRole('dialog')).getByLabelText('Peso (kg)')).toHaveValue('62.5')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    await user.click(withSets as HTMLElement)
    expect(within(screen.getByRole('dialog')).getByLabelText('Peso (kg)')).toHaveValue('')
  })
})
