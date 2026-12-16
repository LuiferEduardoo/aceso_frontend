function base64url(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Unsigned JWT-shaped token with the given claims (the SPA never verifies signatures). */
export function fakeJwt(claims: Record<string, unknown>): string {
  return `${base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${base64url(JSON.stringify(claims))}.signature`
}

/** Fresh access token lasting `lifetimeSeconds` from now, like the backend issues. */
export function accessJwt(lifetimeSeconds = 3600, now = Date.now()): string {
  const iat = Math.floor(now / 1000)
  return fakeJwt({ sub: '1', iat, exp: iat + lifetimeSeconds })
}
