import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'
import type { Routine, WeekSessions, WeekSessionsCreate, WorkoutSession } from './api/types'

// Wednesday of the week 28 dic - 3 ene, which spans two months and two years.
const NOW = new Date(2026, 11, 30, 10)

function makeSession(id: number, scheduled_date: string): WorkoutSession {
  return {
    id,
    scheduled_date,
    status: 'planned',
    routine_id: 4,
    started_at: null,
    finished_at: null,
    notes: null,
    exercises: [],
    created_at: '2026-12-01T10:00:00Z',
  }
}

function makeRoutine(overrides: Partial<Routine> = {}): Routine {
  return { id: 4, name: 'Pierna', description: null, weekdays: [], exercises: [], created_at: '2026-12-01T10:00:00Z', ...overrides }
}

/** Stateful calendar: sessions created by the week endpoint show up in the next list request. */
function mockCalendar(created: WorkoutSession[], skippedExisting = 0, routines: Routine[] = []) {
  const state = { sessions: [] as WorkoutSession[], requests: [] as WeekSessionsCreate[] }
  server.use(
    http.get(apiUrl('/gym/routines'), () => HttpResponse.json(routines)),
    http.get(apiUrl('/gym/sessions'), ({ request }) => {
      const query = new URL(request.url).searchParams
      const [from, to] = [query.get('from') ?? '', query.get('to') ?? '']
      return HttpResponse.json(state.sessions.filter((s) => s.scheduled_date >= from && s.scheduled_date <= to))
    }),
    http.post(apiUrl('/gym/sessions/week'), async ({ request }) => {
      const body = (await request.json()) as WeekSessionsCreate
      state.requests.push(body)
      state.sessions = created
      const result: WeekSessions = { week_start: body.week_start, created, skipped_existing: skippedExisting }
      return HttpResponse.json(result)
    }),
  )
  return state
}

const open = async () => {
  const app = renderApp({ route: '/gym/sessions' })
  const bar = within(await screen.findByRole('group', { name: 'Planificar una semana' }))
  return { ...app, bar }
}
const button = (name: string) => screen.getByRole('button', { name })

describe('week planning', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('adds the current week from the routines and shows the new sessions', async () => {
    const state = mockCalendar([makeSession(1, '2026-12-31'), makeSession(2, '2027-01-02')], 1)
    const { user, bar } = await open()

    expect(bar.getByText('Semana del 28 dic al 3 ene')).toBeInTheDocument()
    await user.click(button('Agregar semana'))

    expect(await screen.findByText('Se crearon 2 sesiones. 1 ya estaba en el calendario.')).toHaveAttribute('role', 'status')
    expect(state.requests).toEqual([{ week_start: '2026-12-28', source: 'routines', not_before: '2026-12-30' }])
    expect(await screen.findAllByRole('link', { name: /Rutina ·/ })).toHaveLength(2)
    // January 2 is already visible in December's grid: the month does not jump.
    expect(screen.getByText('diciembre de 2026')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('copies the previous week into a later one and moves to its month', async () => {
    const state = mockCalendar([makeSession(1, '2027-01-05')])
    const { user, bar } = await open()

    await user.click(button('Semana siguiente'))
    expect(bar.getByText('Semana del 4 ene al 10 ene')).toBeInTheDocument()
    await user.click(button('Copiar semana anterior'))

    expect(await screen.findByText('Se creó 1 sesión.')).toBeInTheDocument()
    expect(state.requests).toEqual([{ week_start: '2027-01-04', source: 'previous_week', not_before: '2026-12-30' }])
    expect(screen.getByText('enero de 2027')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /Rutina ·/ })).toHaveAttribute('href', '/gym/sessions/1')

    // The message belongs to the week it was about.
    await user.click(button('Semana anterior'))
    expect(screen.queryByText('Se creó 1 sesión.')).not.toBeInTheDocument()
  })

  it('does not let past weeks be targeted', async () => {
    mockCalendar([])
    const { user } = await open()

    expect(button('Semana anterior')).toBeDisabled()
    await user.click(button('Semana siguiente'))
    expect(button('Semana anterior')).toBeEnabled()
    await user.click(button('Semana anterior'))
    expect(button('Semana anterior')).toBeDisabled()
  })

  it('disables both actions while one is pending', async () => {
    mockCalendar([])
    server.use(
      http.post(apiUrl('/gym/sessions/week'), async () => {
        await delay('infinite')
      }),
    )
    const { user } = await open()

    await user.click(button('Agregar semana'))
    for (const name of ['Agregar semana', 'Copiar semana anterior', 'Semana siguiente']) {
      expect(button(name)).toBeDisabled()
    }
  })

  it('says when every session was already there', async () => {
    mockCalendar([], 3)
    const { user } = await open()
    await user.click(button('Agregar semana'))
    expect(await screen.findByText('No se crearon sesiones: 3 ya estaban en el calendario.')).toBeInTheDocument()
  })

  it('links to the routines when none has weekdays', async () => {
    mockCalendar([], 0, [makeRoutine()])
    const { user } = await open()
    await user.click(button('Agregar semana'))
    expect(await screen.findByText(/ninguna rutina tiene días de la semana/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Elegir días en las rutinas' })).toHaveAttribute('href', '/gym/routines')
  })

  it('explains that the days of the routines are already gone', async () => {
    mockCalendar([], 0, [makeRoutine({ weekdays: [0] })])
    const { user } = await open()
    await user.click(button('Agregar semana'))
    expect(await screen.findByText(/los días de tus rutinas ya pasaron/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Elegir días en las rutinas' })).not.toBeInTheDocument()
  })

  it('explains when the previous week has nothing to copy', async () => {
    mockCalendar([])
    const { user } = await open()
    await user.click(button('Copiar semana anterior'))
    expect(await screen.findByText(/no tiene sesiones para copiar de hoy en adelante\./)).toBeInTheDocument()

    await user.click(button('Semana siguiente'))
    await user.click(button('Copiar semana anterior'))
    expect(await screen.findByText(/no tiene sesiones para copiar\./)).toBeInTheDocument()
  })

  it('shows an error and allows retrying', async () => {
    mockCalendar([])
    server.use(http.post(apiUrl('/gym/sessions/week'), () => HttpResponse.json({ detail: 'Fallo temporal' }, { status: 500 })))
    const { user } = await open()

    await user.click(button('Agregar semana'))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo agregar la semanaFallo temporal')
    expect(button('Agregar semana')).toBeEnabled()
  })
})

describe('routine weekdays', () => {
  it('saves the chosen days and lists them', async () => {
    let routines = [makeRoutine({ weekdays: [3] })]
    let patched: unknown
    server.use(
      http.get(apiUrl('/gym/exercises'), () => HttpResponse.json([])),
      http.get(apiUrl('/gym/routines'), () => HttpResponse.json(routines)),
      http.get(apiUrl('/gym/routines/4'), () => HttpResponse.json(routines[0])),
      http.patch(apiUrl('/gym/routines/4'), async ({ request }) => {
        patched = await request.json()
        routines = [makeRoutine({ weekdays: [0, 4] })]
        return HttpResponse.json(routines[0])
      }),
    )
    const { user } = renderApp({ route: '/gym/routines/4' })

    const picker = within(await screen.findByRole('group', { name: 'Días de la semana' }))
    expect(picker.getByLabelText('Jue')).toBeChecked()
    await user.click(picker.getByLabelText('Jue'))
    await user.click(picker.getByLabelText('Vie'))
    await user.click(picker.getByLabelText('Lun'))
    await user.click(button('Guardar rutina'))

    expect(await screen.findByText('Lun, Vie')).toBeInTheDocument()
    expect(patched).toEqual({ name: 'Pierna', description: null, weekdays: [0, 4], exercises: [] })
  })

  it('creates a routine without days', async () => {
    let posted: unknown
    server.use(
      http.get(apiUrl('/gym/exercises'), () => HttpResponse.json([])),
      http.get(apiUrl('/gym/routines'), () => HttpResponse.json([])),
      http.post(apiUrl('/gym/routines'), async ({ request }) => {
        posted = await request.json()
        return HttpResponse.json(makeRoutine(), { status: 201 })
      }),
    )
    const { user } = renderApp({ route: '/gym/routines/new' })

    await user.type(await screen.findByLabelText('Nombre'), 'Pierna')
    await user.click(button('Crear rutina'))
    await waitFor(() => expect(posted).toMatchObject({ name: 'Pierna', weekdays: [] }))
  })
})
