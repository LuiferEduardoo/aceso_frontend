import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'
import type { ApiKey, ApiKeyCreate, ApiKeyUpdate } from './api/apiKeysApi'

const DAY_MS = 24 * 60 * 60 * 1000
const PLAINTEXT = 'aceso_Ab12Cd34_s3cr3t-plaintext-value'

function apiKey(overrides: Partial<ApiKey> = {}): ApiKey {
  return {
    id: 1,
    name: 'Script de importación',
    prefix: 'Ab12Cd34',
    scopes: ['gym:read', 'gym:write', 'health:read'],
    expires_at: null,
    created_at: '2026-11-01T10:00:00Z',
    last_used_at: null,
    ...overrides,
  }
}

/** Stateful backend: the list reflects creates, updates and deletes. */
function mockApiKeys(initial: ApiKey[] = []) {
  let keys = [...initial]
  const calls: { created: ApiKeyCreate[]; updated: ApiKeyUpdate[]; deleted: number[] } = {
    created: [],
    updated: [],
    deleted: [],
  }
  server.use(
    http.get(apiUrl('/planner/google/status'), () =>
      HttpResponse.json({ connected: false, calendar_id: null, last_synced_at: null }),
    ),
    http.get(apiUrl('/auth/api-keys'), () => HttpResponse.json(keys)),
    http.post(apiUrl('/auth/api-keys'), async ({ request }) => {
      const body = (await request.json()) as ApiKeyCreate
      calls.created.push(body)
      const created = apiKey({
        id: 99,
        name: body.name,
        prefix: 'Ab12Cd34',
        scopes: body.scopes,
        expires_at: body.expires_at ?? null,
        created_at: new Date().toISOString(),
      })
      keys = [created, ...keys]
      return HttpResponse.json({ ...created, key: PLAINTEXT }, { status: 201 })
    }),
    http.patch(apiUrl('/auth/api-keys/:id'), async ({ request, params }) => {
      const body = (await request.json()) as ApiKeyUpdate
      calls.updated.push(body)
      keys = keys.map((key) =>
        key.id === Number(params.id) ? { ...key, name: body.name ?? key.name, scopes: body.scopes ?? key.scopes } : key,
      )
      return HttpResponse.json(keys.find((key) => key.id === Number(params.id)))
    }),
    http.delete(apiUrl('/auth/api-keys/:id'), ({ params }) => {
      calls.deleted.push(Number(params.id))
      keys = keys.filter((key) => key.id !== Number(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return calls
}

async function findKeysCard() {
  const heading = await screen.findByRole('heading', { name: 'Accesos por API' })
  return heading.closest('section')!
}

async function openCreateDialog(user: ReturnType<typeof renderApp>['user']) {
  const card = await findKeysCard()
  await user.click(within(card).getByRole('button', { name: 'Nueva clave' }))
  return screen.findByRole('form', { name: 'Crear clave de API' })
}

describe('API keys in settings', () => {
  it('lists keys with their prefix, grouped scopes, dates and expiry state', async () => {
    mockApiKeys([
      apiKey(),
      apiKey({
        id: 2,
        name: 'Backup nocturno',
        prefix: 'Zz99Yy88',
        scopes: ['planner:write'],
        expires_at: '2026-01-01T00:00:00Z',
        last_used_at: '2026-01-02T08:30:00Z',
      }),
    ])
    renderApp({ route: '/settings' })

    const list = await screen.findByRole('list', { name: 'Claves de API' })
    const [first, second] = within(list).getAllByRole('listitem').filter((item) => item.parentElement === list)

    expect(within(first).getByText('Script de importación')).toBeInTheDocument()
    expect(within(first).getByText('aceso_Ab12Cd34_…')).toBeInTheDocument()
    expect(within(first).getByText('Gimnasio: Lectura y escritura')).toBeInTheDocument()
    expect(within(first).getByText('Salud: Lectura')).toBeInTheDocument()
    expect(within(first).getByText('Nunca usada')).toBeInTheDocument()
    expect(within(first).getByText('Sin vencimiento')).toBeInTheDocument()

    expect(within(second).getByText('Planificador: Escritura')).toBeInTheDocument()
    expect(within(second).queryByText('Nunca usada')).not.toBeInTheDocument()
    expect(within(second).getByText('Vencida')).toBeInTheDocument()
  })

  it('shows an empty state when there are no keys', async () => {
    mockApiKeys([])
    renderApp({ route: '/settings' })

    expect(await screen.findByText('Aún no tienes claves')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Claves de API' })).not.toBeInTheDocument()
  })

  it('creates a key without expiry, reveals the plaintext once and drops it on close', async () => {
    const calls = mockApiKeys([])
    const { user } = renderApp({ route: '/settings' })
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()

    const form = await openCreateDialog(user)
    await user.type(within(form).getByLabelText('Nombre'), '  Home Assistant  ')
    await user.click(within(form).getByRole('button', { name: 'Solo lectura' }))
    await user.click(within(form).getByRole('button', { name: 'Crear clave' }))

    const dialog = await screen.findByRole('dialog', { name: 'Clave creada' })
    expect(calls.created).toEqual([
      { name: 'Home Assistant', scopes: ['gym:read', 'health:read', 'running:read', 'planner:read'], expires_at: null },
    ])
    expect(within(dialog).getByDisplayValue(PLAINTEXT)).toBeInTheDocument()
    expect(within(dialog).getByText('Guárdala ahora: no podrás verla de nuevo.')).toBeInTheDocument()
    expect(within(dialog).getByText(new RegExp(`X-API-Key: ${PLAINTEXT}`))).toBeInTheDocument()
    // The reveal step can only be closed explicitly.
    expect(within(dialog).queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Copiar' }))
    expect(writeText).toHaveBeenCalledWith(PLAINTEXT)
    expect(await within(dialog).findByRole('button', { name: '¡Copiada!' })).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Ya la guardé' }))

    await waitFor(() => expect(screen.queryByDisplayValue(PLAINTEXT)).not.toBeInTheDocument())
    expect(screen.queryByText(new RegExp(PLAINTEXT))).not.toBeInTheDocument()
    const list = await screen.findByRole('list', { name: 'Claves de API' })
    expect(within(list).getByText('Home Assistant')).toBeInTheDocument()
  })

  it('sends a future aware ISO expiry for a preset and full access scopes', async () => {
    const calls = mockApiKeys([])
    const { user } = renderApp({ route: '/settings' })

    const form = await openCreateDialog(user)
    await user.type(within(form).getByLabelText('Nombre'), 'Zapier')
    await user.click(within(form).getByRole('button', { name: 'Acceso total' }))
    await user.selectOptions(within(form).getByLabelText('Vencimiento'), '30 días')
    const before = Date.now()
    await user.click(within(form).getByRole('button', { name: 'Crear clave' }))

    await screen.findByRole('dialog', { name: 'Clave creada' })
    const [body] = calls.created
    expect(body.scopes).toHaveLength(8)
    expect(body.expires_at).toMatch(/(Z|[+-]\d{2}:\d{2})$/)
    const expires = Date.parse(body.expires_at!)
    expect(expires).toBeGreaterThan(before + 29 * DAY_MS)
    expect(expires).toBeLessThan(before + 31 * DAY_MS)
  })

  it('falls back to selecting the key when the clipboard is unavailable', async () => {
    mockApiKeys([])
    const { user } = renderApp({ route: '/settings' })
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))

    const form = await openCreateDialog(user)
    await user.type(within(form).getByLabelText('Nombre'), 'CLI')
    await user.click(within(form).getByRole('checkbox', { name: 'Running: Lectura' }))
    await user.click(within(form).getByRole('button', { name: 'Crear clave' }))

    const dialog = await screen.findByRole('dialog', { name: 'Clave creada' })
    await user.click(within(dialog).getByRole('button', { name: 'Copiar' }))
    expect(await within(dialog).findByText(/No se pudo copiar automáticamente/)).toBeInTheDocument()
  })

  it('blocks submit without scopes or without a name, and hints that write excludes read', async () => {
    const calls = mockApiKeys([])
    const { user } = renderApp({ route: '/settings' })

    const form = await openCreateDialog(user)
    await user.type(within(form).getByLabelText('Nombre'), 'Sin permisos')
    await user.click(within(form).getByRole('button', { name: 'Crear clave' }))
    expect(await within(form).findByText('Elige al menos un permiso.')).toBeInTheDocument()

    await user.click(within(form).getByRole('checkbox', { name: 'Gimnasio: Escritura' }))
    expect(within(form).getByText(/Escritura no incluye lectura: en Gimnasio/)).toBeInTheDocument()

    await user.clear(within(form).getByLabelText('Nombre'))
    await user.type(within(form).getByLabelText('Nombre'), '   ')
    await user.click(within(form).getByRole('button', { name: 'Crear clave' }))
    expect(await within(form).findByText('Ponle un nombre a la clave')).toBeInTheDocument()

    expect(calls.created).toEqual([])
  })

  it('edits a key and PATCHes the new scopes', async () => {
    const calls = mockApiKeys([apiKey()])
    const { user } = renderApp({ route: '/settings' })

    const card = await findKeysCard()
    await user.click(await within(card).findByRole('button', { name: 'Editar Script de importación' }))
    const form = await screen.findByRole('form', { name: 'Editar clave de API' })
    expect(within(form).getByRole('checkbox', { name: 'Gimnasio: Escritura' })).toBeChecked()

    await user.click(within(form).getByRole('checkbox', { name: 'Gimnasio: Escritura' }))
    await user.click(within(form).getByRole('checkbox', { name: 'Running: Lectura' }))
    await user.click(within(form).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() =>
      expect(calls.updated).toEqual([{ name: 'Script de importación', scopes: ['gym:read', 'health:read', 'running:read'] }]),
    )
    const list = await screen.findByRole('list', { name: 'Claves de API' })
    expect(await within(list).findByText('Running: Lectura')).toBeInTheDocument()
    expect(within(list).getByText('Gimnasio: Lectura')).toBeInTheDocument()
  })

  it('revokes a key after confirmation and removes its row', async () => {
    const calls = mockApiKeys([apiKey(), apiKey({ id: 2, name: 'Backup nocturno', prefix: 'Zz99Yy88' })])
    const { user } = renderApp({ route: '/settings' })

    const card = await findKeysCard()
    await user.click(await within(card).findByRole('button', { name: 'Revocar Backup nocturno' }))
    await user.click(within(card).getByRole('button', { name: 'Sí, revocar' }))

    await waitFor(() => expect(calls.deleted).toEqual([2]))
    await waitFor(() => expect(screen.queryByText('Backup nocturno')).not.toBeInTheDocument())
    expect(screen.getByText('Script de importación')).toBeInTheDocument()
  })

  it('maps a past expiry rejected by the backend to its field', async () => {
    mockApiKeys([])
    server.use(
      http.post(apiUrl('/auth/api-keys'), () =>
        HttpResponse.json({ detail: 'expires_at must be in the future' }, { status: 422 }),
      ),
    )
    const { user } = renderApp({ route: '/settings' })

    const form = await openCreateDialog(user)
    await user.type(within(form).getByLabelText('Nombre'), 'Tarde')
    await user.click(within(form).getByRole('button', { name: 'Solo lectura' }))
    await user.selectOptions(within(form).getByLabelText('Vencimiento'), 'Personalizada')
    await user.type(within(form).getByLabelText('Fecha de vencimiento'), '2099-01-01')
    await user.click(within(form).getByRole('button', { name: 'Crear clave' }))

    expect(await within(form).findByText('La fecha de vencimiento debe ser futura.')).toBeInTheDocument()
  })
})
