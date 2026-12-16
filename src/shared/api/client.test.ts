import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { tokenStore } from '@/shared/auth/tokenStore'
import { apiUrl, server } from '@/test/server'
import { api, unwrap } from './client'
import { ApiError } from './errors'

describe('api client', () => {
  it('sends the bearer token on authenticated calls', async () => {
    tokenStore.set('abc')
    let authorization: string | null = null
    server.use(
      http.get(apiUrl('/gym/exercises'), ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json([])
      }),
    )
    await unwrap(api.GET('/gym/exercises'))
    expect(authorization).toBe('Bearer abc')
  })

  it('renews the token on 401 and retries the request once with the new bearer', async () => {
    tokenStore.set('expired')
    const authorizations: (string | null)[] = []
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/password/change'), async ({ request }) => {
        authorizations.push(request.headers.get('Authorization'))
        bodies.push(await request.json())
        return request.headers.get('Authorization') === 'Bearer fresh'
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json({ detail: 'Invalid or expired token' }, { status: 401 })
      }),
      http.post(apiUrl('/auth/refresh'), () => HttpResponse.json({ access_token: 'fresh', token_type: 'bearer' })),
    )

    const body = { current_password: 'old-secret-1', new_password: 'new-secret-123' }
    const { response } = await api.POST('/auth/password/change', { body })

    expect(response.status).toBe(204)
    expect(authorizations).toEqual(['Bearer expired', 'Bearer fresh'])
    // The body is sent again on the retry.
    expect(bodies).toEqual([body, body])
    expect(tokenStore.get()).toBe('fresh')
  })

  it('runs a single refresh for concurrent 401s', async () => {
    tokenStore.set('expired')
    let refreshes = 0
    server.use(
      http.get(apiUrl('/gym/exercises'), ({ request }) =>
        request.headers.get('Authorization') === 'Bearer fresh'
          ? HttpResponse.json([])
          : HttpResponse.json({ detail: 'Invalid or expired token' }, { status: 401 }),
      ),
      http.post(apiUrl('/auth/refresh'), () => {
        refreshes += 1
        return HttpResponse.json({ access_token: 'fresh', token_type: 'bearer' })
      }),
    )

    const results = await Promise.all([1, 2, 3].map(() => unwrap(api.GET('/gym/exercises'))))

    expect(results).toEqual([[], [], []])
    expect(refreshes).toBe(1)
  })

  it('ends the session when the refresh is rejected, without retrying', async () => {
    tokenStore.set('expired')
    let calls = 0
    let refreshes = 0
    server.use(
      http.get(apiUrl('/gym/exercises'), () => {
        calls += 1
        return HttpResponse.json({ detail: 'Invalid or expired token' }, { status: 401 })
      }),
      http.post(apiUrl('/auth/refresh'), () => {
        refreshes += 1
        return HttpResponse.json({ detail: 'Invalid refresh token' }, { status: 401 })
      }),
    )
    await expect(unwrap(api.GET('/gym/exercises'))).rejects.toMatchObject({ status: 401 })
    expect(tokenStore.get()).toBeNull()
    expect(calls).toBe(1)
    expect(refreshes).toBe(1)
  })

  it('retries a request only once even if the retry answers 401', async () => {
    tokenStore.set('expired')
    let calls = 0
    let refreshes = 0
    server.use(
      http.get(apiUrl('/gym/exercises'), () => {
        calls += 1
        return HttpResponse.json({ detail: 'Invalid or expired token' }, { status: 401 })
      }),
      http.post(apiUrl('/auth/refresh'), () => {
        refreshes += 1
        return HttpResponse.json({ access_token: 'fresh', token_type: 'bearer' })
      }),
    )
    await expect(unwrap(api.GET('/gym/exercises'))).rejects.toMatchObject({ status: 401 })
    expect(calls).toBe(2)
    expect(refreshes).toBe(1)
  })

  it('sends no bearer to /auth/refresh and /auth/logout and never refreshes on their 401', async () => {
    tokenStore.set('abc')
    const seen: { path: string; authorization: string | null; credentials: RequestCredentials }[] = []
    const record = (status: number) => ({ request }: { request: Request }) => {
      seen.push({
        path: new URL(request.url).pathname,
        authorization: request.headers.get('Authorization'),
        credentials: request.credentials,
      })
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json({ detail: 'nope' }, { status })
    }
    server.use(http.post(apiUrl('/auth/refresh'), record(401)), http.post(apiUrl('/auth/logout'), record(204)))

    await api.POST('/auth/refresh')
    await api.POST('/auth/logout')

    expect(seen).toEqual([
      { path: '/api/auth/refresh', authorization: null, credentials: 'include' },
      { path: '/api/auth/logout', authorization: null, credentials: 'include' },
    ])
    // A 401 from the refresh endpoint itself does not touch the session or start another refresh.
    expect(tokenStore.get()).toBe('abc')
  })

  it('keeps the session on a failed login (401 from /auth/login)', async () => {
    tokenStore.set('still-valid')
    server.use(
      http.post(apiUrl('/auth/login'), () => HttpResponse.json({ detail: 'Incorrect email or password' }, { status: 401 })),
    )
    const call = unwrap(
      api.POST('/auth/login', {
        body: { username: 'a@b.co', password: 'x', scope: '' },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    )
    await expect(call).rejects.toThrow('Incorrect email or password')
    expect(tokenStore.get()).toBe('still-valid')
  })

  it('turns network failures into an ApiError with status 0', async () => {
    server.use(http.get(apiUrl('/gym/exercises'), () => HttpResponse.error()))
    const error = await unwrap(api.GET('/gym/exercises')).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(0)
  })
})
