export interface TokenLifetime {
  /** `iat` claim in milliseconds since epoch. */
  issuedAt: number
  /** `exp` claim in milliseconds since epoch. */
  expiresAt: number
}

function decodePayload(token: string): unknown {
  const payload = token.split('.')[1]
  if (!payload) return null
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  return JSON.parse(atob(padded))
}

/**
 * Reads the `iat` and `exp` claims of a JWT without verifying it (the server does that).
 * Returns null when the token is malformed or either claim is missing.
 */
export function readTokenLifetime(token: string): TokenLifetime | null {
  try {
    const claims = decodePayload(token)
    if (typeof claims !== 'object' || claims === null) return null
    const { iat, exp } = claims as { iat?: unknown; exp?: unknown }
    if (typeof iat !== 'number' || typeof exp !== 'number' || !(exp > iat)) return null
    return { issuedAt: iat * 1000, expiresAt: exp * 1000 }
  } catch {
    return null
  }
}
