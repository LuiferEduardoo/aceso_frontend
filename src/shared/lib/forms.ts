import { z } from 'zod'

/**
 * Parses a numeric form value. Accepts a decimal comma ("2,5") as well as a dot, since
 * mobile keyboards in Spanish locales show a comma for `inputMode="decimal"`.
 * Returns `undefined` for blank input and `NaN` for anything that is not a number.
 */
export function parseNumberInput(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined
  if (typeof value === 'number') return value
  const text = String(value).trim()
  if (text === '') return undefined
  return Number(text.replace(',', '.'))
}

const toOptionalNumber = (value: unknown, ctx: z.core.ParsePayload) => {
  const parsed = parseNumberInput(value)
  if (parsed !== undefined && Number.isNaN(parsed)) {
    ctx.issues.push({ code: 'custom', message: 'Introduce un número válido', input: value })
    return value
  }
  return parsed
}

/** Optional numeric form field: empty input becomes `undefined`. */
export function optionalNumber(schema: z.ZodNumber = z.number()) {
  return z.preprocess(toOptionalNumber, schema.optional())
}

export function requiredNumber(schema: z.ZodNumber = z.number()) {
  return z.preprocess(toOptionalNumber, schema)
}

/** Optional text field: blank input becomes `undefined`. */
export const optionalText = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().optional(),
)

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha')

/** Converts `undefined` into `null` so PATCH payloads clear optional fields. */
export function orNull<T>(value: T | undefined): T | null {
  return value === undefined ? null : value
}

/** Converts a number/undefined into a string for form default values. */
export function numberToInput(value: number | null | undefined): string {
  return value == null ? '' : String(value)
}
