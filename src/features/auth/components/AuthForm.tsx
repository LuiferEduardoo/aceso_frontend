import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Button, ErrorMessage, Input, PasswordInput } from '@/shared/ui'

const loginSchema = z.object({
  email: z.email('Introduce un correo electrónico válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
})

const registerSchema = z.object({
  email: z.email('Introduce un correo electrónico válido'),
  password: z
    .string()
    .min(8, 'Usa al menos 8 caracteres')
    .max(128, 'Usa como máximo 128 caracteres'),
})

export type AuthFormValues = z.infer<typeof loginSchema>

/** How long the password border stays tinted after a rejected sign-in. */
const ERROR_FLASH_MS = 1200

interface AuthFormProps {
  mode: 'login' | 'register'
  onSubmit: (values: AuthFormValues) => void
  pending: boolean
  error: unknown
  /** Rejected submits so far; each one refocuses and briefly tints the password field. */
  failedAttempts?: number
  /** Signed in: the submit button turns into a check and the fields lock. */
  succeeded?: boolean
}

/** Presentational email/password form shared by login and registration. */
export function AuthForm({ mode, onSubmit, pending, error, failedAttempts = 0, succeeded = false }: AuthFormProps) {
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(mode === 'login' ? loginSchema : registerSchema),
    defaultValues: { email: '', password: '' },
  })
  // The tint lasts until the timer marks this attempt as seen; a new failure re-tints.
  const [settledAttempts, setSettledAttempts] = useState(0)
  const flashing = failedAttempts > settledAttempts

  useEffect(() => {
    if (failedAttempts === 0) return
    setFocus('password', { shouldSelect: true })
    const timer = setTimeout(() => setSettledAttempts(failedAttempts), ERROR_FLASH_MS)
    return () => clearTimeout(timer)
  }, [failedAttempts, setFocus])

  return (
    <form
      onSubmit={handleSubmit((values) => {
        if (!succeeded) onSubmit(values)
      })}
      className="flex flex-col gap-4"
      noValidate
      data-success={succeeded ? '' : undefined}
    >
      <fieldset disabled={succeeded} className="contents">
        <Input label="Correo electrónico" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <PasswordInput
          label="Contraseña"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          error={errors.password?.message}
          hint={mode === 'register' ? 'Entre 8 y 128 caracteres.' : undefined}
          className={flashing ? 'border-danger!' : undefined}
          {...register('password')}
        />
        {mode === 'login' && (
          <Link
            to="/forgot-password"
            className="-mt-2 self-end rounded text-sm font-semibold text-brand-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        )}
      </fieldset>
      {Boolean(error) && (
        <div key={failedAttempts} className="slide-in">
          <ErrorMessage error={error} />
        </div>
      )}
      {succeeded ? (
        <div
          role="status"
          className="auth-success flex items-center justify-center gap-2 rounded-xl bg-brand px-4.5 py-2.5 text-sm font-semibold text-on-brand shadow-soft"
        >
          <SuccessCheck />
          ¡Bienvenido!
        </div>
      ) : (
        <Button type="submit" loading={pending}>
          {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </Button>
      )}
    </form>
  )
}

/** Check inside a circle; the tick draws itself in (static under reduced motion). */
function SuccessCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-5">
      <circle className="auth-check-ring" cx="12" cy="12" r="10" strokeWidth="2" />
      <path className="auth-check-tick" d="M7.5 12.5l3 3 6-6.5" pathLength={1} strokeDasharray="1" />
    </svg>
  )
}
