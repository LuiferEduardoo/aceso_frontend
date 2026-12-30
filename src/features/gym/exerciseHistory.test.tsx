import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'
import type { Exercise, ExerciseHistoryEntry, ExerciseSet } from './api/types'
import { weightSeries } from './components/history/weightSeries'

const exercise: Exercise = {
  id: 7,
  name: 'Treadmill',
  muscle_group: 'cardio',
  secondary_muscles: [],
  equipment: 'cardio_machine',
  exercise_type: 'cardio',
  instructions: null,
  image_url: null,
  working_weight_kg: null,
  catalog_id: null,
  catalog_images: null,
  created_at: '2026-10-01T10:00:00Z',
}

const emptySet: ExerciseSet = {
  id: 1,
  set_number: 1,
  reps: null,
  weight_kg: null,
  added_weight_kg: null,
  duration_s: null,
  distance_m: null,
  rpe: null,
  completed: true,
  notes: null,
  intervals: [],
}

function entry(id: number, date: string, ...sets: Partial<ExerciseSet>[]): ExerciseHistoryEntry {
  return {
    session_exercise_id: id,
    session_id: id + 100,
    scheduled_date: date,
    sets: sets.map((set, index) => ({ ...emptySet, id: id * 10 + index, set_number: index + 1, ...set })),
  }
}

/** Serves `entries` honoring limit and offset, recording every query string. */
function mockHistory(entries: ExerciseHistoryEntry[]) {
  const queries: Record<string, string>[] = []
  server.use(
    http.get(apiUrl('/gym/exercises'), () => HttpResponse.json([exercise])),
    http.get(apiUrl('/gym/exercises/7/history'), ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams)
      queries.push(query)
      const offset = Number(query.offset)
      return HttpResponse.json(entries.slice(offset, offset + Number(query.limit)))
    }),
  )
  return queries
}

const open = () => renderApp({ route: '/gym/exercises/7/history' })
const items = async () => within(await screen.findByRole('list', { name: 'Sesiones' })).getAllByRole('listitem')

describe('exercise history', () => {
  it('is reachable from the exercise list and shows sets and intervals', async () => {
    mockHistory([
      entry(2, '2026-10-20', {
        duration_s: 1800,
        distance_m: 5000,
        rpe: 7.5,
        intervals: [
          { position: 1, duration_s: 300, distance_m: null, speed: 9.5, incline_pct: 2, level: null },
          { position: 2, duration_s: null, distance_m: 400, speed: 12, incline_pct: null, level: 6 },
        ],
      }),
      entry(1, '2026-10-01', { reps: 8, weight_kg: 61.25, added_weight_kg: 10 }),
    ])
    const { user, router } = renderApp({ route: '/gym/exercises' })
    await user.click(await screen.findByRole('link', { name: 'Historial de Treadmill' }))
    expect(await screen.findByRole('heading', { name: 'Historial de Treadmill' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/gym/exercises/7/history')

    const [newest, oldest] = await items()
    expect(within(newest).getByRole('link', { name: /20 de oct/ })).toHaveAttribute('href', '/gym/sessions/102')
    const sets = within(newest).getByRole('table', { name: /^Series del/ })
    for (const text of ['30:00', '5.00 km', '7.5']) expect(within(sets).getByText(text)).toBeInTheDocument()
    expect(within(sets).queryByRole('columnheader', { name: 'Peso' })).not.toBeInTheDocument()

    const intervals = within(newest).getByRole('table', { name: 'Intervalos de la serie 1' })
    const rows = within(intervals).getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent))
    expect(rows).toEqual([
      ['Intervalo', 'Duración', 'Distancia', 'Velocidad', 'Inclinación', 'Nivel'],
      ['1', '5:00', '—', '9.5', '2 %', '—'],
      ['2', '—', '400 m', '12', '—', '6'],
    ])

    expect(within(oldest).getByText('61.25 kg (+10 kg)')).toBeInTheDocument()
    expect(within(oldest).queryByText(/Intervalos/)).not.toBeInTheDocument()
  })

  it('filters by date, validates the order and clears', async () => {
    const queries = mockHistory([entry(1, '2026-10-01', { reps: 8 })])
    const { user } = open()
    await items()
    expect(queries).toEqual([{ limit: '20', offset: '0' }])

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-10-05' } })
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-10-01' } })
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('"Desde" debe ser igual o anterior a "Hasta".')
    expect(queries).toHaveLength(1)

    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '' } })
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    await waitFor(() => expect(queries.at(-1)).toEqual({ from: '2026-10-05', limit: '20', offset: '0' }))

    await user.click(screen.getByRole('button', { name: 'Limpiar' }))
    expect(screen.getByLabelText('Desde')).toHaveValue('')
    await waitFor(() => expect(queries.at(-1)).toEqual({ limit: '20', offset: '0' }))
  })

  it('loads more entries until the last page and survives a failed page', async () => {
    const entries = Array.from({ length: 25 }, (_, i) => entry(25 - i, `2026-10-${String(25 - i).padStart(2, '0')}`, { reps: 5 }))
    const queries = mockHistory(entries)
    const { user } = open()
    expect(await items()).toHaveLength(20)

    server.use(
      http.get(apiUrl('/gym/exercises/7/history'), () => HttpResponse.json({ detail: 'Boom' }, { status: 500 }), { once: true }),
    )
    await user.click(screen.getByRole('button', { name: 'Cargar más' }))
    expect(await screen.findByText('Boom')).toBeInTheDocument()
    expect(await items()).toHaveLength(20)

    await user.click(screen.getByRole('button', { name: 'Cargar más' }))
    await waitFor(async () => expect(await items()).toHaveLength(25))
    expect(queries.at(-1)).toEqual({ limit: '20', offset: '20' })
    expect(screen.queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument()
    expect(screen.queryByText('Boom')).not.toBeInTheDocument()
  })

  it('explains in the empty state that only completed sets count', async () => {
    mockHistory([])
    open()
    expect(await screen.findByText('Aún no hay historial')).toBeInTheDocument()
    expect(screen.getByText(/solo aparecen las series marcadas como hechas/)).toBeInTheDocument()
  })

  it('shows the error when the history cannot be loaded', async () => {
    mockHistory([])
    server.use(
      http.get(apiUrl('/gym/exercises/7/history'), () => HttpResponse.json({ detail: 'Exercise not found' }, { status: 404 })),
    )
    open()
    expect(await screen.findByText('Exercise not found')).toBeInTheDocument()
  })

  it('charts the heaviest weight per day only when there is a trend', async () => {
    const lifts = [
      entry(3, '2026-10-20', { weight_kg: 70 }, { weight_kg: 75 }),
      entry(2, '2026-10-20', { weight_kg: 60 }),
      entry(1, '2026-10-01', { weight_kg: 65 }, { reps: 5 }),
    ]
    expect(weightSeries(lifts)).toEqual([
      { date: '2026-10-01', weight: 65 },
      { date: '2026-10-20', weight: 75 },
    ])

    mockHistory(lifts)
    const { unmount } = open()
    expect(await screen.findByRole('img', { name: 'Peso máximo (kg) a lo largo del tiempo' })).toBeInTheDocument()
    unmount()

    mockHistory([lifts[2]])
    open()
    await items()
    expect(screen.queryByRole('img', { name: /Peso máximo/ })).not.toBeInTheDocument()
  })
})
