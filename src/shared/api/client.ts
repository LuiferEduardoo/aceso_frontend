import createClient, { type Middleware } from 'openapi-fetch'
import { tokenStore } from '@/shared/auth/tokenStore'
import { resolveApiBaseUrl } from './baseUrl'
import { ApiError, normalizeApiError, toNetworkError } from './errors'
import { refreshSession } from './session'
import type { components, paths } from './schema'

export type Schemas = components['schemas']

export { resolveApiBaseUrl }

// Token-less endpoints: no bearer is sent and a 401 from them never triggers a refresh.
const PUBLIC_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/password/forgot',
  '/auth/password/reset',
  '/auth/refresh',
  '/auth/logout',
]

function isPublicRequest(request: Request): boolean {
  const { pathname } = new URL(request.url)
  return PUBLIC_PATHS.some((path) => pathname.endsWith(path))
}

function bearerOf(request: Request): string | null {
  const header = request.headers.get('Authorization')
  return header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null
}

export const authMiddleware: Middleware = {
  onRequest({ request }) {
    const token = tokenStore.get()
    if (token && !isPublicRequest(request)) {
      request.headers.set('Authorization', `Bearer ${token}`)
    }
    return request
  },
}

/** A token that works for a request that just got 401 with `sentToken`. */
function renewedToken(sentToken: string | null): Promise<string | null> {
  // Another request already refreshed while this one was in flight: reuse its token.
  const current = tokenStore.get()
  if (current !== null && current !== sentToken) return Promise.resolve(current)
  return refreshSession()
}

/**
 * Sends the request; when an authenticated call answers 401, renews the access token through
 * the refresh cookie (one shared refresh for concurrent 401s) and retries it once. If the
 * session cannot be renewed the original 401 is returned (and the token is already cleared).
 */
async function fetchWithRefresh(request: Request): Promise<Response> {
  if (isPublicRequest(request)) return globalThis.fetch(request)
  // Clone before sending: a body can only be read once.
  const retry = request.clone()
  const response = await globalThis.fetch(request)
  if (response.status !== 401) return response
  const token = await renewedToken(bearerOf(request))
  if (token === null) return response
  retry.headers.set('Authorization', `Bearer ${token}`)
  return globalThis.fetch(retry)
}

export const api = createClient<paths>({
  baseUrl: resolveApiBaseUrl(),
  // The refresh cookie must travel on login/refresh/logout; harmless elsewhere (CORS allows it).
  credentials: 'include',
  // Resolve fetch lazily so test interceptors (msw) and polyfills are picked up.
  fetch: fetchWithRefresh,
})
api.use(authMiddleware)

interface ApiResult<T> {
  data?: T
  error?: unknown
  response: Response
}

/** Awaits an openapi-fetch call and returns its data or throws a normalized ApiError. */
export async function unwrap<T>(call: Promise<ApiResult<T>>): Promise<NonNullable<T>> {
  let result: ApiResult<T>
  try {
    result = await call
  } catch (cause) {
    if (cause instanceof ApiError) throw cause
    throw toNetworkError(cause)
  }
  if (!result.response.ok) {
    throw normalizeApiError(result.response.status, result.error)
  }
  return result.data as NonNullable<T>
}
