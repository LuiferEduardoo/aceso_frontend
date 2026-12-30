import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'
import type { Resolution, ResolutionCreate, ResolutionUpdate } from './api/types'
import { defaultResolutionYear } from './components/resolutions/resolutionYear'

const YEAR = defaultResolutionYear()
const CELEBRATION = '¡Propósito cumplido!'

const makeResolution = (id: number, overrides: Partial<Resolution> = {}): Resolution => ({
  id,
  year: YEAR,
  title: `Propósito ${id}`,
  notes: null,
  status: 'active',
  target_value: null,
  current_value: 0,
  unit: null,
  achieved_at: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  ...overrides,
})

const books = makeResolution(1, { title: 'Leer más', target_value: 12, current_value: 3, unit: 'libros' })

/** Stateful backend that achieves a resolution once its progress reaches the target. */
function mockResolutions(initial: Resolution[] = []) {
  const state = { items: [...initial], posts: [] as ResolutionCreate[], patches: [] as ResolutionUpdate[] }
  server.use(
    http.get(apiUrl('/planner/resolutions'), ({ request }) => {
      const year = Number(new URL(request.url).searchParams.get('year'))
      return HttpResponse.json(state.items.filter((r) => r.year === year))
    }),
    http.post(apiUrl('/planner/resolutions'), async ({ request }) => {
      const body = (await request.json()) as ResolutionCreate
      state.posts.push(body)
      const created = makeResolution(100 + state.posts.length, body as Partial<Resolution>)
      state.items.push(created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.patch(apiUrl('/planner/resolutions/:id'), async ({ params, request }) => {
      const body = (await request.json()) as ResolutionUpdate
      state.patches.push(body)
      const index = state.items.findIndex((r) => r.id === Number(params.id))
      const updated = { ...state.items[index], ...body } as Resolution
      if (body.current_value != null && updated.target_value != null && updated.current_value >= updated.target_value) updated.status = 'achieved'
      state.items[index] = updated
      return HttpResponse.json(updated)
    }),
    http.delete(apiUrl('/planner/resolutions/:id'), ({ params }) => {
      state.items = state.items.filter((r) => r.id !== Number(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return state
}

const open = () => renderApp({ route: '/planner/resolutions' })

describe('resolutions', () => {
  it('opens on the coming year in December, in the planner timezone', () => {
    expect(defaultResolutionYear(new Date('2026-12-29T12:00:00Z'))).toBe(2027)
    expect(defaultResolutionYear(new Date('2027-01-02T12:00:00Z'))).toBe(2027)
    // Still December 31st in Bogotá.
    expect(defaultResolutionYear(new Date('2027-01-01T02:00:00Z'))).toBe(2027)
    expect(defaultResolutionYear(new Date('2026-12-01T02:00:00Z'))).toBe(2026)
  })

  it('is in the navigation and adds several in a row from the keyboard', async () => {
    const state = mockResolutions()
    const { user } = open()
    expect(await screen.findByText(`Tu ${YEAR} está por escribirse`)).toBeInTheDocument()
    expect(within(screen.getByRole('complementary')).getByRole('link', { name: 'Propósitos' })).toHaveAttribute('aria-current', 'page')

    const field = screen.getByLabelText(`Nuevo propósito para ${YEAR}`)
    await user.type(field, '{Enter}')
    expect(await screen.findByText('Escribe tu propósito')).toBeInTheDocument()
    await user.type(field, ' Dormir mejor {Enter}Ahorrar{Enter}')
    expect(field).toHaveFocus()
    expect(field).toHaveValue('')

    expect(await screen.findByText('Ahorrar')).toBeInTheDocument()
    expect(screen.getByText('Dormir mejor')).toBeInTheDocument()
    expect(state.posts).toEqual([
      { year: YEAR, title: 'Dormir mejor' },
      { year: YEAR, title: 'Ahorrar' },
    ])
    expect(screen.getByText('0 de 2 cumplidos')).toBeInTheDocument()
  })

  it('gives the text back when it could not be saved', async () => {
    mockResolutions()
    server.use(http.post(apiUrl('/planner/resolutions'), () => HttpResponse.json({ detail: 'Boom' }, { status: 500 })))
    const { user } = open()
    const field = await screen.findByLabelText(`Nuevo propósito para ${YEAR}`)
    await user.type(field, 'Ahorrar{Enter}')
    expect(await screen.findByText('Boom')).toBeInTheDocument()
    expect(field).toHaveValue('Ahorrar')
  })

  it('creates a measurable one and edits it', async () => {
    const state = mockResolutions()
    const { user } = open()
    await user.click(await screen.findByRole('button', { name: 'Con meta o notas' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Nuevo propósito' }))
    await user.type(dialog.getByLabelText('Propósito'), 'Correr')
    await user.type(dialog.getByLabelText('Unidad'), 'km')
    await user.click(dialog.getByRole('button', { name: 'Crear propósito' }))
    expect(await dialog.findByText('Indica la meta de esa unidad')).toBeInTheDocument()
    await user.type(dialog.getByLabelText('Meta'), '500,5')
    await user.click(dialog.getByRole('button', { name: 'Crear propósito' }))

    expect(await screen.findByRole('progressbar', { name: 'Progreso de Correr' })).toHaveAttribute('aria-valuenow', '0')
    expect(state.posts).toEqual([{ year: YEAR, title: 'Correr', notes: null, target_value: 500.5, unit: 'km' }])

    await user.click(screen.getByRole('button', { name: 'Editar: Correr' }))
    const editor = within(screen.getByRole('dialog', { name: 'Editar propósito' }))
    await user.type(editor.getByLabelText('Notas'), 'Poco a poco')
    await user.click(editor.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('Poco a poco')).toBeInTheDocument()
    expect(state.patches[0]).toEqual({ title: 'Correr', notes: 'Poco a poco', target_value: 500.5, unit: 'km' })
  })

  it('tracks progress and celebrates only when the target is reached', async () => {
    const state = mockResolutions([books])
    const { user } = open()
    const bar = await screen.findByRole('progressbar', { name: 'Progreso de Leer más' })
    expect(bar).toHaveAttribute('aria-valuetext', '3 de 12 libros, 25 %')

    const setProgress = async (value: string) => {
      const field = screen.getByLabelText('Avance de Leer más')
      await user.clear(field)
      await user.type(field, `${value}{Enter}`)
    }
    await setProgress('-1')
    expect(screen.getByRole('alert')).toHaveTextContent('igual o mayor que 0')
    await setProgress('6')
    expect(await screen.findByText('6 de 12 libros')).toBeInTheDocument()
    expect(screen.queryByText(CELEBRATION)).not.toBeInTheDocument()

    await setProgress('12')
    expect(await screen.findByText(CELEBRATION)).toBeInTheDocument()
    expect(await screen.findByText('1 de 1 cumplidos')).toBeInTheDocument()
    expect(screen.queryByLabelText('Avance de Leer más')).not.toBeInTheDocument()
    expect(state.patches).toEqual([{ current_value: 6 }, { current_value: 12 }])
  })

  it('drops, resumes, achieves and deletes', async () => {
    const state = mockResolutions([makeResolution(1), makeResolution(2)])
    const { user } = open()
    await user.click(await screen.findByRole('button', { name: 'Dejar: Propósito 1' }))
    expect(await screen.findByText('0 de 1 cumplidos')).toBeInTheDocument()
    expect(screen.getByText(/1 dejado/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retomar: Propósito 1' }))
    expect(await screen.findByText('0 de 2 cumplidos')).toBeInTheDocument()
    expect(screen.queryByText(CELEBRATION)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Marcar como cumplido: Propósito 1' }))
    expect(await screen.findByText(CELEBRATION)).toBeInTheDocument()
    expect(state.patches).toEqual([{ status: 'dropped' }, { status: 'active' }, { status: 'achieved' }])

    await user.click(screen.getByRole('button', { name: 'Eliminar: Propósito 2' }))
    expect(state.items).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Confirmar' }))
    await waitFor(() => expect(screen.queryByText('Propósito 2')).not.toBeInTheDocument())
  })

  it('switches years and does not celebrate a failed change', async () => {
    mockResolutions([makeResolution(1), makeResolution(2, { year: YEAR - 1, title: 'El año pasado' })])
    server.use(http.patch(apiUrl('/planner/resolutions/:id'), () => HttpResponse.json({ detail: 'Boom' }, { status: 500 })))
    const { user } = open()
    await user.click(await screen.findByRole('button', { name: 'Marcar como cumplido: Propósito 1' }))
    expect(await screen.findByText('Boom')).toBeInTheDocument()
    expect(screen.queryByText(CELEBRATION)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Año anterior' }))
    expect(await screen.findByText('El año pasado')).toBeInTheDocument()
    expect(screen.queryByText('Propósito 1')).not.toBeInTheDocument()
  })
})
