import { api, unwrap, type Schemas } from '@/shared/api/client'

export type User = Schemas['UserRead']
export type Credentials = { email: string; password: string }

/** OAuth2 password flow: the backend expects a form-urlencoded body with `username`. */
export function login({ email, password }: Credentials): Promise<Schemas['Token']> {
  return unwrap(
    api.POST('/auth/login', {
      body: { username: email, password, scope: '' },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }),
  )
}

export function register(credentials: Credentials): Promise<User> {
  return unwrap(api.POST('/auth/register', { body: credentials }))
}

export function fetchCurrentUser(): Promise<User> {
  return unwrap(api.GET('/auth/me'))
}

/**
 * Domain error details from the backend password use cases
 * (`aceso/identity/application/passwords.py`). They arrive as 422 `{"detail": "..."}`.
 */
export const PASSWORD_ERRORS = {
  invalidResetToken: 'Invalid or expired reset token',
  wrongCurrentPassword: 'Current password is incorrect',
  samePassword: 'New password must differ from the current password',
} as const

/** Answers 202 with the same message whether or not the email has an account. */
export function requestPasswordReset(email: string): Promise<Schemas['Message']> {
  return unwrap(api.POST('/auth/password/forgot', { body: { email } }))
}

/** 204 on success; invalid, expired and used tokens all fail with 422. Revokes every session. */
export async function resetPassword(body: Schemas['PasswordReset']): Promise<void> {
  await unwrap(api.POST('/auth/password/reset', { body }))
}

/** 204 on success. Revokes every access token, including the one that made the request. */
export async function changePassword(body: Schemas['PasswordChange']): Promise<void> {
  await unwrap(api.POST('/auth/password/change', { body }))
}
