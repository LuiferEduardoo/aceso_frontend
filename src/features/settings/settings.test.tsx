import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'

describe('settings page', () => {
  it('holds the Garmin connection and connects with the given credentials', async () => {
    let body: unknown
    server.use(
      http.get(apiUrl('/planner/google/status'), () =>
        HttpResponse.json({ connected: false, calendar_id: null, last_synced_at: null }),
      ),
      http.get(apiUrl('/auth/api-keys'), () => HttpResponse.json([])),
      http.post(apiUrl('/health/garmin/connect'), async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = renderApp({ route: '/settings' })

    const form = await screen.findByRole('form', { name: 'Conectar Garmin' })
    await user.type(within(form).getByLabelText('Correo de Garmin'), 'runner@example.com')
    await user.type(within(form).getByLabelText('Contraseña de Garmin'), 'secret')
    await user.click(within(form).getByRole('button', { name: 'Conectar' }))

    expect(await screen.findByText('Garmin conectado.')).toBeInTheDocument()
    await waitFor(() => expect(body).toEqual({ email: 'runner@example.com', password: 'secret' }))
  })

  describe('change password', () => {
    function mockSettingsApi() {
      server.use(
        http.get(apiUrl('/planner/google/status'), () =>
          HttpResponse.json({ connected: false, calendar_id: null, last_synced_at: null }),
        ),
        http.get(apiUrl('/auth/api-keys'), () => HttpResponse.json([])),
      )
    }

    async function fillForm(
      user: ReturnType<typeof renderApp>['user'],
      { current, next, confirm = next }: { current: string; next: string; confirm?: string },
    ) {
      const form = await screen.findByRole('form', { name: 'Cambiar contraseña' })
      if (current) await user.type(within(form).getByLabelText('Contraseña actual'), current)
      await user.type(within(form).getByLabelText('Nueva contraseña'), next)
      await user.type(within(form).getByLabelText('Confirmar nueva contraseña'), confirm)
      await user.click(within(form).getByRole('button', { name: 'Cambiar contraseña' }))
      return form
    }

    it('posts the passwords, signs out and lands on login with a notice', async () => {
      mockSettingsApi()
      let body: unknown
      let authorization: string | null = null
      server.use(
        http.post(apiUrl('/auth/password/change'), async ({ request }) => {
          authorization = request.headers.get('Authorization')
          body = await request.json()
          return new HttpResponse(null, { status: 204 })
        }),
      )
      const { user, router } = renderApp({ route: '/settings' })

      await fillForm(user, { current: 'old-secret-1', next: 'new-secret-123' })

      expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
      await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
      expect(screen.getByText('Contraseña cambiada. Inicia sesión de nuevo.')).toBeInTheDocument()
      expect(body).toEqual({ current_password: 'old-secret-1', new_password: 'new-secret-123' })
      expect(authorization).toBe('Bearer test-token')
      expect(window.localStorage.getItem('aceso.accessToken')).toBeNull()
    })

    it('flags a wrong current password on its field and shakes the card', async () => {
      mockSettingsApi()
      server.use(
        http.post(apiUrl('/auth/password/change'), () =>
          HttpResponse.json({ detail: 'Current password is incorrect' }, { status: 422 }),
        ),
      )
      const { user, router } = renderApp({ route: '/settings' })

      const form = await fillForm(user, { current: 'wrong-pass', next: 'new-secret-123' })

      const current = within(form).getByLabelText('Contraseña actual')
      expect(await within(form).findByText('La contraseña actual no es correcta.')).toBeInTheDocument()
      expect(current).toHaveAttribute('aria-invalid', 'true')
      const card = form.closest('section')!
      await waitFor(() => expect(card).toHaveAttribute('data-shake-phase', 'a'))
      expect(router.state.location.pathname).toBe('/settings')
      expect(window.localStorage.getItem('aceso.accessToken')).toBe('test-token')
    })

    it('validates length, confirmation and reuse before posting', async () => {
      mockSettingsApi()
      let posted = false
      server.use(
        http.post(apiUrl('/auth/password/change'), () => {
          posted = true
          return new HttpResponse(null, { status: 204 })
        }),
      )
      const { user } = renderApp({ route: '/settings' })

      const form = await fillForm(user, { current: 'old-secret-1', next: 'short', confirm: 'other' })
      expect(await within(form).findByText('Usa al menos 8 caracteres')).toBeInTheDocument()

      const next = within(form).getByLabelText('Nueva contraseña')
      const confirm = within(form).getByLabelText('Confirmar nueva contraseña')
      await user.clear(next)
      await user.type(next, 'new-secret-123')
      await user.clear(confirm)
      await user.type(confirm, 'new-secret-124')
      await user.click(within(form).getByRole('button', { name: 'Cambiar contraseña' }))
      expect(await within(form).findByText('Las contraseñas no coinciden')).toBeInTheDocument()

      await user.clear(next)
      await user.type(next, 'old-secret-1')
      await user.clear(confirm)
      await user.type(confirm, 'old-secret-1')
      await user.click(within(form).getByRole('button', { name: 'Cambiar contraseña' }))
      expect(await within(form).findByText('La nueva contraseña debe ser distinta de la actual.')).toBeInTheDocument()

      expect(posted).toBe(false)
    })
  })
})
