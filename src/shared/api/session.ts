import createClient from 'openapi-fetch'
import { readTokenLifetime } from '@/shared/auth/jwt'
import { tokenStore } from '@/shared/auth/tokenStore'
import { resolveApiBaseUrl } from './baseUrl'
import type { paths } from './schema'

/** How long before the access token expires the proactive refresh runs. */
export const REFRESH_LEAD_MS = 60_000

// Bare client (no auth middleware): these calls carry the httpOnly refresh cookie, never a bearer.
const sessionApi = createClient<paths>({
  baseUrl: resolveApiBaseUrl(),
  credentials: 'include',
  fetch: (input: Request) => globalThis.fetch(input),
})

let inFlight: Promise<string | null> | null = null
// Bumped on sign-out so a refresh that was already running cannot sign the user back in.
let sessionEpoch = 0

async function requestNewToken(): Promise<string | null> {
  const epoch = sessionEpoch
  try {
    const { data, response } = await sessionApi.POST('/auth/refresh')
    if (epoch !== sessionEpoch) return null
    if (data) {
      tokenStore.set(data.access_token)
      return data.access_token
    }
    // 401: no cookie, or it expired, was revoked or reused. The session is over.
    if (response.status === 401) tokenStore.clear()
    return null
  } catch {
    // Network failure: keep the current state; the next request tries again.
    return null
  }
}

/**
 * Exchanges the refresh cookie for a new access token and stores it. Concurrent callers share
 * one request. Resolves to the new token, or null when the session could not be renewed (a 401
 * also clears the stored token). Never rejects.
 */
export function refreshSession(): Promise<string | null> {
  if (inFlight) return inFlight
  const pending = requestNewToken().finally(() => {
    if (inFlight === pending) inFlight = null
  })
  inFlight = pending
  return pending
}

/**
 * Ends the session: drops the access token now and asks the backend to revoke the refresh
 * session and clear its cookie (fire-and-forget; failures are ignored).
 */
export function endSession(): void {
  sessionEpoch += 1
  inFlight = null
  tokenStore.clear()
  sessionApi.POST('/auth/logout').catch(() => undefined)
}

/**
 * Schedules a refresh shortly before `token` expires and returns a cancel function. The delay
 * comes from the token's own lifetime (`exp - iat`), so a skewed device clock does not matter.
 */
export function scheduleTokenRefresh(token: string): () => void {
  const lifetime = readTokenLifetime(token)
  if (!lifetime) return () => undefined
  const lifetimeMs = lifetime.expiresAt - lifetime.issuedAt
  const delay = Math.max(lifetimeMs - REFRESH_LEAD_MS, lifetimeMs / 2)
  const timer = setTimeout(() => {
    if (tokenStore.get() === token) void refreshSession()
  }, delay)
  return () => clearTimeout(timer)
}

/** Forgets any in-flight refresh and sign-out state. Test helper. */
export function resetSession(): void {
  sessionEpoch += 1
  inFlight = null
  tokenStore.clear()
}
