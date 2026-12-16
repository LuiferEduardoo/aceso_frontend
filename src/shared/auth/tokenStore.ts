/** Key used by earlier builds that persisted the access token; removed so old tokens don't linger. */
const LEGACY_TOKEN_KEY = 'aceso.accessToken'

type Listener = () => void

function removeLegacyToken(): void {
  try {
    window.localStorage.removeItem(LEGACY_TOKEN_KEY)
  } catch {
    // Storage can be unavailable (private mode, blocked site data); nothing to clean up then.
  }
}

removeLegacyToken()

let currentToken: string | null = null
const listeners = new Set<Listener>()

/**
 * Observable access-token store, kept in memory only. The long-lived session is the httpOnly
 * refresh cookie; after a reload the token is recovered through `/auth/refresh`.
 */
export const tokenStore = {
  get(): string | null {
    return currentToken
  },
  set(token: string | null): void {
    if (token === currentToken) return
    currentToken = token
    listeners.forEach((listener) => listener())
  },
  clear(): void {
    tokenStore.set(null)
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
