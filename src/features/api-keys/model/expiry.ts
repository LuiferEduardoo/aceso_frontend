import { addDays, endOfDay, isValid, parseISO } from 'date-fns'

export type ExpiryOption = 'never' | '30' | '90' | '365' | 'custom'

export const EXPIRY_OPTIONS: ReadonlyArray<{ value: ExpiryOption; label: string }> = [
  { value: 'never', label: 'Sin vencimiento' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
  { value: '365', label: '1 año' },
  { value: 'custom', label: 'Personalizada' },
]

/** A custom date expires at the end of that local day. */
export function customExpiry(date: string): Date | null {
  const parsed = parseISO(date)
  return isValid(parsed) ? endOfDay(parsed) : null
}

/** The `expires_at` to send: an aware ISO datetime (UTC `Z`), or null for no expiry. */
export function expiryToIso(option: ExpiryOption, customDate: string, now: Date = new Date()): string | null {
  if (option === 'never') return null
  if (option === 'custom') return customExpiry(customDate)?.toISOString() ?? null
  return addDays(now, Number(option)).toISOString()
}

export function isExpired(expiresAt: string | null, now: Date = new Date()): boolean {
  return expiresAt !== null && parseISO(expiresAt) <= now
}
