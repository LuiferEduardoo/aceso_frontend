import type { ReactNode } from 'react'

interface AuthCardProps {
  title: string
  /** Line under the title. */
  description?: string
  footer: ReactNode
  children: ReactNode
  /** Failed submit count; every change replays the shake (alternating keyframe names restart it). */
  failedAttempts?: number
  /** Successful sign-in: the card scales down and fades out before navigation. */
  succeeded?: boolean
}

/** Form card + footer link rendered inside `AuthLayout`'s outlet. */
export function AuthCard({ title, description = 'Tu bienestar, a tu ritmo.', footer, children, failedAttempts = 0, succeeded = false }: AuthCardProps) {
  const shakePhase = failedAttempts === 0 ? undefined : failedAttempts % 2 === 1 ? 'a' : 'b'
  return (
    <>
      <div
        className="auth-card rounded-3xl border border-line bg-surface-raised p-6 shadow-lift sm:p-8"
        data-shake={failedAttempts}
        data-shake-phase={shakePhase}
        data-phase={succeeded ? 'success' : undefined}
      >
        <h1 className="mb-1 text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
        <p className="mb-6 text-sm text-ink-muted">{description}</p>
        {children}
      </div>
      <p className="mt-6 text-center text-sm text-ink-muted [&_a]:font-semibold [&_a]:text-brand-ink">{footer}</p>
    </>
  )
}
