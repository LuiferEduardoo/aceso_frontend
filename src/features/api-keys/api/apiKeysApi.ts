import { api, unwrap, type Schemas } from '@/shared/api/client'

export type ApiKey = Schemas['ApiKeyRead']
export type CreatedApiKey = Schemas['ApiKeyCreatedRead']
export type ApiKeyCreate = Schemas['ApiKeyCreate']
export type ApiKeyUpdate = Schemas['ApiKeyUpdate']
export type Scope = Schemas['Scope']

/** Mirrors `API_KEY_NAME_MAX_LENGTH` in the backend (`aceso/identity/domain/api_keys.py`). */
export const API_KEY_NAME_MAX_LENGTH = 100

/**
 * Domain error details from the backend API key use cases (`aceso/identity/application/api_keys.py`
 * and `Principal.ensure_session` in `domain/api_keys.py`), mapped to statuses by
 * `aceso/shared/api/errors.py`: NotFoundError → 404, InvalidOperationError → 422,
 * PermissionDeniedError → 403. They arrive as `{"detail": "..."}`.
 */
export const API_KEY_ERRORS = {
  notFound: 'API key not found',
  pastExpiry: 'expires_at must be in the future',
  noScopes: 'An API key needs at least one scope',
  /** Dynamic suffix: "... between 1 and 100 characters". */
  nameLengthPrefix: 'API key name must be between',
  sessionRequired: 'This operation requires a user session, not an API key',
} as const

const path = (id: number) => ({ params: { path: { api_key_id: id } } })

/** Every endpoint needs a user session (bearer); an API key gets 403. */
export const apiKeysApi = {
  /** Newest first. Plaintext keys are never listed. */
  list: (): Promise<ApiKey[]> => unwrap(api.GET('/auth/api-keys')),
  /** The response carries the plaintext `key`, shown only once. */
  create: (body: ApiKeyCreate): Promise<CreatedApiKey> => unwrap(api.POST('/auth/api-keys', { body })),
  update: (id: number, body: ApiKeyUpdate): Promise<ApiKey> =>
    unwrap(api.PATCH('/auth/api-keys/{api_key_id}', { ...path(id), body })),
  /** 204; revokes the key immediately. */
  revoke: async (id: number): Promise<void> => {
    await unwrap(api.DELETE('/auth/api-keys/{api_key_id}', path(id)))
  },
}
