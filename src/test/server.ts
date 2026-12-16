import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { resolveApiBaseUrl } from '@/shared/api/baseUrl'

/** Absolute URL of a backend path as the SPA calls it (through the /api prefix). */
export function apiUrl(path: string): string {
  return `${resolveApiBaseUrl()}${path}`
}

// Defaults that survive `resetHandlers()`: no refresh cookie, and logout always succeeds.
// Tests override them with `server.use(...)`.
export const sessionHandlers = [
  http.post(apiUrl('/auth/refresh'), () => HttpResponse.json({ detail: 'Invalid refresh token' }, { status: 401 })),
  http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 204 })),
]

export const server = setupServer(...sessionHandlers)
