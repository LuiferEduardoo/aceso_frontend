import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp, TEST_USER } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'

const GENERIC_CONFIRMATION = 'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña.'
const FORGOT_DETAIL = 'If an account exists for that email, a password reset link has been sent to it.'

describe('forgot password', () => {
  it('opens from the login form', async () => {
    const { user, router, container } = renderApp({ route: '/login', signedIn: false })
    const brand = container.querySelector('[data-auth-brand]')

    await user.click(await screen.findByRole('link', { name: '¿Olvidaste tu contraseña?' }))

    expect(await screen.findByRole('heading', { name: 'Recuperar contraseña' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/forgot-password')
    // Same layout instance: the brand panel stays mounted and switches to the night scene.
    expect(container.querySelector('[data-auth-brand]')).toBe(brand)
    await waitFor(() => expect(brand).toHaveAttribute('data-scene', 'forgot'))
    expect(container.querySelector('[data-auth-layout]')).toHaveAttribute('data-side', 'brand-left')
  })

  it('submits the email and shows the generic confirmation', async () => {
    let body: unknown
    server.use(
      http.post(apiUrl('/auth/password/forgot'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ detail: FORGOT_DETAIL }, { status: 202 })
      }),
    )
    const { user } = renderApp({ route: '/forgot-password', signedIn: false })

    await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }))

    expect(await screen.findByText(GENERIC_CONFIRMATION)).toBeInTheDocument()
    expect(body).toEqual({ email: TEST_USER.email })
    expect(screen.queryByLabelText('Correo electrónico')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reenviar enlace' })).toBeDisabled()
    expect(screen.getByText('Podrás reenviarlo en 30 s.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' })).toHaveAttribute('href', '/login')
  })

  it('shows the same confirmation for an unknown email', async () => {
    server.use(
      http.post(apiUrl('/auth/password/forgot'), () => HttpResponse.json({ detail: FORGOT_DETAIL }, { status: 202 })),
    )
    const { user } = renderApp({ route: '/forgot-password', signedIn: false })

    await user.type(await screen.findByLabelText('Correo electrónico'), 'nobody@example.com')
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }))

    expect(await screen.findByText(GENERIC_CONFIRMATION)).toBeInTheDocument()
  })

  it('validates the email before sending', async () => {
    const { user } = renderApp({ route: '/forgot-password', signedIn: false })

    await user.type(await screen.findByLabelText('Correo electrónico'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }))

    expect(await screen.findByText('Introduce un correo electrónico válido')).toBeInTheDocument()
  })
})

describe('reset password', () => {
  async function fillPasswords(user: ReturnType<typeof renderApp>['user'], password: string, confirm = password) {
    await user.type(await screen.findByLabelText('Nueva contraseña'), password)
    await user.type(screen.getByLabelText('Confirmar contraseña'), confirm)
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
  }

  it('posts the token and new password, then lands on login with a notice', async () => {
    let body: unknown
    server.use(
      http.post(apiUrl('/auth/password/reset'), async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user, router } = renderApp({ route: '/reset-password?token=abc123', signedIn: false })

    expect(await screen.findByRole('heading', { name: 'Restablecer contraseña' })).toBeInTheDocument()
    // The token leaves the visible URL as soon as it is read.
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(router.state.location.pathname).toBe('/reset-password')

    await fillPasswords(user, 'new-secret-123')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.getByText('Contraseña actualizada. Inicia sesión con tu nueva contraseña.')).toBeInTheDocument()
    expect(body).toEqual({ token: 'abc123', new_password: 'new-secret-123' })
  })

  it('stays open for a signed-in user and signs them out on success', async () => {
    server.use(http.post(apiUrl('/auth/password/reset'), () => new HttpResponse(null, { status: 204 })))
    const { user, router } = renderApp({ route: '/reset-password?token=abc123' })

    await fillPasswords(user, 'new-secret-123')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(window.localStorage.getItem('aceso.accessToken')).toBeNull()
    expect(screen.getByText('Contraseña actualizada. Inicia sesión con tu nueva contraseña.')).toBeInTheDocument()
  })

  it('blocks the submit when the confirmation does not match', async () => {
    let posted = false
    server.use(
      http.post(apiUrl('/auth/password/reset'), () => {
        posted = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user, router } = renderApp({ route: '/reset-password?token=abc123', signedIn: false })

    await fillPasswords(user, 'new-secret-123', 'new-secret-124')

    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument()
    expect(posted).toBe(false)
    expect(router.state.location.pathname).toBe('/reset-password')
  })

  it('explains an invalid or expired token and links to a new request', async () => {
    server.use(
      http.post(apiUrl('/auth/password/reset'), () =>
        HttpResponse.json({ detail: 'Invalid or expired reset token' }, { status: 422 }),
      ),
    )
    const { user } = renderApp({ route: '/reset-password?token=used', signedIn: false })

    await fillPasswords(user, 'new-secret-123')

    expect(await screen.findByText('El enlace no es válido o expiró.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Solicitar un enlace nuevo' })).toHaveAttribute('href', '/forgot-password')
    expect(screen.queryByLabelText('Nueva contraseña')).not.toBeInTheDocument()
  })

  it('shows an error state when the link has no token', async () => {
    renderApp({ route: '/reset-password', signedIn: false })

    expect(await screen.findByRole('alert')).toHaveTextContent('Al enlace le falta su código.')
    expect(screen.getByRole('link', { name: 'Solicitar un enlace nuevo' })).toHaveAttribute('href', '/forgot-password')
    expect(screen.queryByLabelText('Nueva contraseña')).not.toBeInTheDocument()
  })
})
