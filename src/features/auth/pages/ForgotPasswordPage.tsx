import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Button, ErrorMessage, Input } from '@/shared/ui'
import { AuthCard } from '../components/AuthCard'
import { useForgotPassword } from '../hooks/usePasswordMutations'

/** Seconds before another link can be requested for the same email. */
const RESEND_COOLDOWN_S = 30

const forgotSchema = z.object({
  email: z.email('Introduce un correo electrónico válido'),
})

type ForgotValues = z.infer<typeof forgotSchema>

/** Counts down to zero once per second from each `restart()`. */
function useCooldown() {
  const [remaining, setRemaining] = useState(0)
  useEffect(() => {
    if (remaining <= 0) return
    const timer = setTimeout(() => setRemaining((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [remaining])
  return { remaining, restart: () => setRemaining(RESEND_COOLDOWN_S) }
}

/**
 * Requests a reset link. The backend answers the same for known and unknown emails, so the
 * confirmation never says whether the account exists.
 */
export function ForgotPasswordPage() {
  const forgot = useForgotPassword()
  const cooldown = useCooldown()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [resent, setResent] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } })

  const send = (email: string, isResend: boolean) => {
    if (forgot.isPending) return
    forgot.mutate(email, {
      onSuccess: () => {
        setSentTo(email)
        setResent(isResend)
        cooldown.restart()
      },
    })
  }

  return (
    <AuthCard
      title="Recuperar contraseña"
      description="Te enviaremos un enlace para elegir una nueva."
      footer={<>¿La recordaste? <Link className="underline underline-offset-2" to="/login">Inicia sesión</Link></>}
    >
      {sentTo === null ? (
        <form onSubmit={handleSubmit(({ email }) => send(email, false))} className="flex flex-col gap-4" noValidate>
          <Input label="Correo electrónico" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          {Boolean(forgot.error) && (
            <div className="slide-in">
              <ErrorMessage error={forgot.error} />
            </div>
          )}
          <Button type="submit" loading={forgot.isPending}>
            Enviar enlace
          </Button>
        </form>
      ) : (
        <div className="slide-in flex flex-col gap-4">
          <div role="status" className="flex items-start gap-3 rounded-2xl border border-brand-line bg-brand-soft p-4 text-sm text-brand-ink">
            <EnvelopeIcon />
            <div className="flex flex-col gap-1">
              <p className="font-semibold">Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña.</p>
              <p className="text-ink-muted">
                Revisa tu bandeja de entrada (y la de spam).{resent ? ' Te enviamos un enlace nuevo.' : ''}
              </p>
            </div>
          </div>
          {Boolean(forgot.error) && <ErrorMessage error={forgot.error} />}
          <div className="flex flex-col gap-1">
            <Button variant="secondary" loading={forgot.isPending} disabled={cooldown.remaining > 0} onClick={() => send(sentTo, true)}>
              Reenviar enlace
            </Button>
            {cooldown.remaining > 0 && (
              <p className="text-center text-xs text-ink-muted">Podrás reenviarlo en {cooldown.remaining} s.</p>
            )}
          </div>
          <Link
            to="/login"
            className="self-center rounded text-sm font-semibold text-brand-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Volver a iniciar sesión
          </Link>
        </div>
      )}
    </AuthCard>
  )
}

function EnvelopeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 size-5 shrink-0">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M4 7l8 6 8-6" />
    </svg>
  )
}
