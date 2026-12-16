import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { tokenStore } from '@/shared/auth/tokenStore'
import { accessJwt } from '@/test/jwt'
import { apiUrl, server } from '@/test/server'
import { endSession, REFRESH_LEAD_MS, refreshSession, scheduleTokenRefresh } from './session'

function captureRefreshes(token: () => string | null = () => 'renewed') {
  const requests: Request[] = []
  server.use(
    http.post(apiUrl('/auth/refresh'), ({ request }) => {
      requests.push(request)
      const next = token()
      return next
        ? HttpResponse.json({ access_token: next, token_type: 'bearer' })
        : HttpResponse.json({ detail: 'Invalid refresh token' }, { status: 401 })
    }),
  )
  return requests
}

describe('session', () => {
  afterEach(() => vi.useRealTimers())

  it('refreshes with the cookie (credentials include) and without a bearer', async () => {
    tokenStore.set('old')
    const requests = captureRefreshes()

    await expect(refreshSession()).resolves.toBe('renewed')

    expect(tokenStore.get()).toBe('renewed')
    expect(requests).toHaveLength(1)
    expect(requests[0].credentials).toBe('include')
    expect(requests[0].headers.get('Authorization')).toBeNull()
  })

  it('shares one request between concurrent refreshes', async () => {
    const requests = captureRefreshes()
    const results = await Promise.all([refreshSession(), refreshSession(), refreshSession()])
    expect(results).toEqual(['renewed', 'renewed', 'renewed'])
    expect(requests).toHaveLength(1)
  })

  it('ends the session when the refresh cookie is rejected', async () => {
    tokenStore.set('old')
    captureRefreshes(() => null)
    await expect(refreshSession()).resolves.toBeNull()
    expect(tokenStore.get()).toBeNull()
  })

  it('does not sign back in when a refresh finishes after sign-out', async () => {
    tokenStore.set('old')
    captureRefreshes()
    const pending = refreshSession()
    endSession()
    await expect(pending).resolves.toBeNull()
    expect(tokenStore.get()).toBeNull()
  })

  it('logs out with the cookie and without a bearer', async () => {
    tokenStore.set('current')
    const logouts: Request[] = []
    server.use(
      http.post(apiUrl('/auth/logout'), ({ request }) => {
        logouts.push(request)
        return new HttpResponse(null, { status: 204 })
      }),
    )

    endSession()

    expect(tokenStore.get()).toBeNull()
    await vi.waitFor(() => expect(logouts).toHaveLength(1))
    expect(logouts[0].credentials).toBe('include')
    expect(logouts[0].headers.get('Authorization')).toBeNull()
  })

  it('ignores a failing logout call', async () => {
    tokenStore.set('current')
    let called = false
    server.use(
      http.post(apiUrl('/auth/logout'), () => {
        called = true
        return HttpResponse.error()
      }),
    )
    endSession()
    await vi.waitFor(() => expect(called).toBe(true))
    expect(tokenStore.get()).toBeNull()
  })

  describe('proactive refresh', () => {
    it('refreshes shortly before the access token expires', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
      const token = accessJwt(3600)
      tokenStore.set(token)
      const requests = captureRefreshes()

      scheduleTokenRefresh(token)
      await vi.advanceTimersByTimeAsync(3600_000 - REFRESH_LEAD_MS - 1)
      expect(requests).toHaveLength(0)

      await vi.advanceTimersByTimeAsync(1)
      await vi.waitFor(() => expect(tokenStore.get()).toBe('renewed'))
      expect(requests).toHaveLength(1)
    })

    it('uses the token lifetime, not the device clock', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
      // Issued "two hours ago" by a server whose clock is behind: still a fresh 60-minute token.
      const token = accessJwt(3600, Date.now() - 2 * 3600_000)
      tokenStore.set(token)
      const requests = captureRefreshes()

      scheduleTokenRefresh(token)
      await vi.advanceTimersByTimeAsync(60_000)
      expect(requests).toHaveLength(0)
    })

    it('does nothing once cancelled', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
      const token = accessJwt(3600)
      tokenStore.set(token)
      const requests = captureRefreshes()

      const cancel = scheduleTokenRefresh(token)
      cancel()
      await vi.advanceTimersByTimeAsync(3600_000)
      expect(requests).toHaveLength(0)
    })
  })
})
