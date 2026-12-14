import { z } from 'zod'
import { ApiError } from '@/shared/api/errors'

/** Backend password policy (`Password` in the identity API schemas): 8 to 128 characters. */
export const newPasswordSchema = z
  .string()
  .min(8, 'Usa al menos 8 caracteres')
  .max(128, 'Usa como máximo 128 caracteres')

export const NEW_PASSWORD_HINT = 'Entre 8 y 128 caracteres.'
export const PASSWORD_MISMATCH = 'Las contraseñas no coinciden'

/** A 422 domain error (`{"detail": "..."}`) with exactly this backend detail. */
export function isDomainError(error: unknown, detail: string): boolean {
  return error instanceof ApiError && error.status === 422 && error.message === detail
}

/** Field-level messages of a FastAPI validation error (empty for anything else). */
export function validationFieldErrors(error: unknown): Record<string, string> {
  return error instanceof ApiError && error.status === 422 ? error.fieldErrors : {}
}
