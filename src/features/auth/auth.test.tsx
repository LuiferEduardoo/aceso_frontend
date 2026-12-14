import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp, TEST_USER } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'

describe('authentication flow', () => {
  it('logs in with a form-urlencoded body, stores the token and redirects to the app', async () => {
    let contentType: string | null = null
    let body: URLSearchParams | null = null
    server.use(
      http.post(apiUrl('/auth/login'), async ({ request }) => {
        contentType = request.headers.get('Content-Type')
        body = new URLSearchParams(await request.text())
        return HttpResponse.json({ access_token: 'jwt-123', token_type: 'bearer' })
      }),
      http.get(apiUrl('/gym/sessions'), () => HttpResponse.json([])),
    )
    const { user, router } = renderApp({ route: '/login', signedIn: false })

    await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await user.click(await screen.findByRole('button', { name: 'Abrir menú de perfil' }))
    expect(await screen.findByText(TEST_USER.email)).toBeInTheDocument()
    expect(contentType).toBe('application/x-www-form-urlencoded')
    expect(body!.get('username')).toBe(TEST_USER.email)
    expect(body!.get('password')).toBe('secret-pass')
    expect(window.localStorage.getItem('aceso.accessToken')).toBe('jwt-123')
    await waitFor(() => expect(router.state.location.pathname).toBe('/gym/sessions'))
  })

  it('shows the backend message when credentials are wrong', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () => HttpResponse.json({ detail: 'Incorrect email or password' }, { status: 401 })),
    )
    const { user } = renderApp({ route: '/login', signedIn: false })

    await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
    await user.type(screen.getByLabelText('Contraseña'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument()
    expect(window.localStorage.getItem('aceso.accessToken')).toBeNull()
  })

  it('redirects protected routes to login without a session', async () => {
    const { router } = renderApp({ route: '/running/plans', signedIn: false })
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('clears the token and returns to login when the API answers 401', async () => {
    server.use(
      http.get(apiUrl('/gym/exercises'), () => HttpResponse.json({ detail: 'Invalid or expired token' }, { status: 401 })),
    )
    const { router } = renderApp({ route: '/gym/exercises' })

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.localStorage.getItem('aceso.accessToken')).toBeNull()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('logs out from the app shell', async () => {
    server.use(http.get(apiUrl('/gym/sessions'), () => HttpResponse.json([])))
    const { user } = renderApp({ route: '/gym' })
    await user.click(await screen.findByRole('button', { name: 'Abrir menú de perfil' }))
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.localStorage.getItem('aceso.accessToken')).toBeNull()
  })

  describe('auth screen interactions', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('marks the card for a shake on every failed login and keeps the error visible', async () => {
      server.use(
        http.post(apiUrl('/auth/login'), () => HttpResponse.json({ detail: 'Incorrect email or password' }, { status: 401 })),
      )
      const { user, container } = renderApp({ route: '/login', signedIn: false })

      await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
      const password = screen.getByLabelText('Contraseña')
      await user.type(password, 'wrong')
      const card = container.querySelector('.auth-card')!
      expect(card).toHaveAttribute('data-shake', '0')

      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
      expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument()
      await waitFor(() => expect(card).toHaveAttribute('data-shake', '1'))
      expect(card).toHaveAttribute('data-shake-phase', 'a')
      await waitFor(() => expect(password).toHaveFocus())

      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
      await waitFor(() => expect(card).toHaveAttribute('data-shake', '2'))
      expect(card).toHaveAttribute('data-shake-phase', 'b')
      expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument()
    })

    it('toggles password visibility without submitting the form', async () => {
      let submitted = false
      server.use(
        http.post(apiUrl('/auth/login'), () => {
          submitted = true
          return HttpResponse.json({ access_token: 'jwt-123', token_type: 'bearer' })
        }),
      )
      const { user } = renderApp({ route: '/login', signedIn: false })

      await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
      const password = screen.getByLabelText('Contraseña')
      await user.type(password, 'secret-pass')
      expect(password).toHaveAttribute('type', 'password')

      const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' })
      expect(toggle).toHaveAttribute('type', 'button')
      expect(toggle).toHaveAttribute('aria-pressed', 'false')
      await user.click(toggle)

      expect(password).toHaveAttribute('type', 'text')
      const hide = screen.getByRole('button', { name: 'Ocultar contraseña' })
      expect(hide).toHaveAttribute('aria-pressed', 'true')
      await user.click(hide)
      expect(password).toHaveAttribute('type', 'password')
      expect(password).toHaveValue('secret-pass')
      expect(submitted).toBe(false)
      expect(window.localStorage.getItem('aceso.accessToken')).toBeNull()
    })

    it('switches from login to register keeping the same brand panel mounted', async () => {
      const { user, router, container } = renderApp({ route: '/login', signedIn: false })
      await screen.findByRole('heading', { name: 'Iniciar sesión' })
      const brand = container.querySelector('[data-auth-brand]')
      expect(brand).toHaveAttribute('data-scene', 'login')

      await user.click(screen.getByRole('link', { name: 'Crea una' }))

      expect(await screen.findByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/register')
      expect(container.querySelector('[data-auth-brand]')).toBe(brand)
      await waitFor(() => expect(brand).toHaveAttribute('data-scene', 'register'))
      expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toBeInTheDocument()

      await user.click(screen.getByRole('link', { name: 'Inicia sesión' }))
      expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
      expect(container.querySelector('[data-auth-brand]')).toBe(brand)
    })

    it('swaps the panels and rewords the brand copy for each scene', async () => {
      const { user, container } = renderApp({ route: '/login', signedIn: false })
      await screen.findByRole('heading', { name: 'Iniciar sesión' })
      const layout = container.querySelector('[data-auth-layout]')
      expect(layout).toHaveAttribute('data-scene', 'login')
      expect(layout).toHaveAttribute('data-side', 'brand-left')
      expect(screen.getByRole('heading', { name: 'Cuida tu cuerpo, celebra cada paso.' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Empieza hoy tu camino.' })).not.toBeInTheDocument()

      await user.click(screen.getByRole('link', { name: 'Crea una' }))

      expect(await screen.findByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument()
      expect(layout).toHaveAttribute('data-scene', 'register')
      expect(layout).toHaveAttribute('data-side', 'brand-right')
      expect(screen.getByRole('heading', { name: 'Empieza hoy tu camino.' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Cuida tu cuerpo, celebra cada paso.' })).not.toBeInTheDocument()

      await user.click(screen.getByRole('link', { name: 'Inicia sesión' }))

      expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
      expect(layout).toHaveAttribute('data-side', 'brand-left')
      expect(screen.getByRole('heading', { name: 'Cuida tu cuerpo, celebra cada paso.' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Empieza hoy tu camino.' })).not.toBeInTheDocument()
    })

    it('shows the loading splash after a successful login and removes it on the target route', async () => {
      server.use(
        http.post(apiUrl('/auth/login'), () => HttpResponse.json({ access_token: 'jwt-123', token_type: 'bearer' })),
        http.get(apiUrl('/gym/sessions'), () => HttpResponse.json([])),
      )
      const { user, router } = renderApp({ route: '/login', signedIn: false })

      await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
      await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

      expect(await screen.findByText('Cargando…')).toBeInTheDocument()
      await waitFor(() => expect(router.state.location.pathname).toBe('/gym/sessions'))
      await waitFor(() => expect(screen.queryByText('Cargando…')).not.toBeInTheDocument())
      expect(window.localStorage.getItem('aceso.accessToken')).toBe('jwt-123')
    })

    it('never shows the splash when the login fails', async () => {
      server.use(
        http.post(apiUrl('/auth/login'), () => HttpResponse.json({ detail: 'Incorrect email or password' }, { status: 401 })),
      )
      const { user, router } = renderApp({ route: '/login', signedIn: false })

      await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
      await user.type(screen.getByLabelText('Contraseña'), 'wrong')
      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

      expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument()
      expect(screen.queryByText('Cargando…')).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/login')
    })

    it('shows the success state before landing on the target route', async () => {
      // Full motion so the celebration delay is real (jsdom has no matchMedia by default).
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }))
      let logins = 0
      server.use(
        http.post(apiUrl('/auth/login'), () => {
          logins += 1
          return HttpResponse.json({ access_token: 'jwt-123', token_type: 'bearer' })
        }),
        http.get(apiUrl('/gym/sessions'), () => HttpResponse.json([])),
      )
      const { user, router, container } = renderApp({ route: '/login', signedIn: false })

      await user.type(await screen.findByLabelText('Correo electrónico'), TEST_USER.email)
      await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

      expect(await screen.findByText('¡Bienvenido!')).toHaveAttribute('role', 'status')
      expect(screen.queryByRole('button', { name: 'Iniciar sesión' })).not.toBeInTheDocument()
      expect(screen.getByLabelText('Contraseña')).toBeDisabled()
      expect(container.querySelector('[data-auth-brand]')).toHaveAttribute('data-celebrate')
      expect(router.state.location.pathname).toBe('/login')

      await waitFor(() => expect(router.state.location.pathname).toBe('/gym/sessions'))
      expect(window.localStorage.getItem('aceso.accessToken')).toBe('jwt-123')
      expect(logins).toBe(1)
    })
  })
})
