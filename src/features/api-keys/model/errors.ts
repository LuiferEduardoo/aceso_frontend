import { ApiError } from '@/shared/api/errors'
import { API_KEY_ERRORS, API_KEY_NAME_MAX_LENGTH } from '../api/apiKeysApi'

export type ApiKeyErrorField = 'name' | 'scopes' | 'customDate'

export const API_KEY_MESSAGES = {
  name: `El nombre debe tener entre 1 y ${API_KEY_NAME_MAX_LENGTH} caracteres.`,
  scopes: 'Elige al menos un permiso.',
  pastExpiry: 'La fecha de vencimiento debe ser futura.',
  notFound: 'Esta clave ya no existe; puede que se haya revocado.',
  sessionRequired: 'Solo puedes gestionar claves desde una sesión iniciada, no con una clave de API.',
} as const

export interface ApiKeyErrorDescription {
  /** The form field the error belongs to, when it maps to one. */
  field?: ApiKeyErrorField
  error: ApiError | unknown
}

/** Maps backend API key errors (domain details and FastAPI validation) to Spanish copy. */
export function describeApiKeyError(error: unknown): ApiKeyErrorDescription {
  if (!(error instanceof ApiError)) return { error }
  const spanish = (message: string, field?: ApiKeyErrorField) => ({ field, error: new ApiError(error.status, message) })

  if (error.status === 404) return spanish(API_KEY_MESSAGES.notFound)
  if (error.status === 403 && error.message === API_KEY_ERRORS.sessionRequired) {
    return spanish(API_KEY_MESSAGES.sessionRequired)
  }
  if (error.status !== 422) return { error }

  if (error.message === API_KEY_ERRORS.pastExpiry || error.fieldErrors.expires_at) {
    return spanish(API_KEY_MESSAGES.pastExpiry, 'customDate')
  }
  if (error.message === API_KEY_ERRORS.noScopes || Object.keys(error.fieldErrors).some((key) => key.startsWith('scopes'))) {
    return spanish(API_KEY_MESSAGES.scopes, 'scopes')
  }
  if (error.message.startsWith(API_KEY_ERRORS.nameLengthPrefix) || error.fieldErrors.name) {
    return spanish(API_KEY_MESSAGES.name, 'name')
  }
  return { error }
}
