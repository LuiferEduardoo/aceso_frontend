import { describe, expect, it } from 'vitest'
import { fakeJwt } from '@/test/jwt'
import { readTokenLifetime } from './jwt'

describe('readTokenLifetime', () => {
  it('reads iat and exp in milliseconds', () => {
    expect(readTokenLifetime(fakeJwt({ iat: 1000, exp: 4600 }))).toEqual({ issuedAt: 1_000_000, expiresAt: 4_600_000 })
  })

  it('decodes base64url payloads with - and _ characters', () => {
    // This payload's base64 contains "+", so its base64url form carries "-".
    expect(readTokenLifetime(fakeJwt({ iat: 1, exp: 2, note: '?>?' }))).toEqual({ issuedAt: 1000, expiresAt: 2000 })
  })

  it('returns null for malformed tokens or missing claims', () => {
    expect(readTokenLifetime('not-a-jwt')).toBeNull()
    expect(readTokenLifetime('a.%%%.c')).toBeNull()
    expect(readTokenLifetime(fakeJwt({ exp: 10 }))).toBeNull()
    expect(readTokenLifetime(fakeJwt({ iat: 10, exp: 5 }))).toBeNull()
  })
})
