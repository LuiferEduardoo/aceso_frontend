import { cn } from '@/shared/lib/cn'

const LEVELS = [
  { label: 'Muy débil', bar: 'bg-danger' },
  { label: 'Débil', bar: 'bg-danger' },
  { label: 'Aceptable', bar: 'bg-warning-ink' },
  { label: 'Buena', bar: 'bg-brand' },
  { label: 'Fuerte', bar: 'bg-brand' },
] as const

/**
 * Rough 0-4 score: length first (the backend only asks for 8+ characters), then variety.
 * A hint for the user, not a policy: nothing is rejected on it.
 */
function passwordScore(password: string): number {
  if (password.length < 8) return password.length === 0 ? 0 : 1
  let score = 1
  if (password.length >= 12) score += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 0.5
  if (/[^A-Za-z0-9]/.test(password)) score += 0.5
  return Math.min(4, Math.floor(score))
}

/** Four bars plus a word; hidden until something is typed. */
export function PasswordStrength({ password }: { password: string }) {
  if (password.length === 0) return null
  const score = passwordScore(password)
  const level = LEVELS[score]
  return (
    <div className="-mt-2 flex items-center gap-3" data-strength={score}>
      <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              'h-1.5 rounded-full transition-colors duration-300 motion-reduce:transition-none',
              step <= Math.max(score, 1) ? level.bar : 'bg-line',
            )}
          />
        ))}
      </div>
      <p className="shrink-0 text-xs font-semibold text-ink-muted">Seguridad: {level.label.toLowerCase()}</p>
    </div>
  )
}
