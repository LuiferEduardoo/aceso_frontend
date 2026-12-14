import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { Button, ErrorMessage, PasswordInput } from '@/shared/ui'
import { PASSWORD_ERRORS } from '../api/authApi'
import { AuthCard } from '../components/AuthCard'
import {
  isDomainError,
  NEW_PASSWORD_HINT,
  newPasswordSchema,
  PASSWORD_MISMATCH,
  validationFieldErrors,
} from '../components/passwordFields'
import { PasswordStrength } from '../components/PasswordStrength'
import { useAuth } from '../hooks/authContext'
import { useResetPassword } from '../hooks/usePasswordMutations'
import { loginNotice } from '../loginNotice'

const PASSWORD_RESET_NOTICE = 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.'

const resetSchema = z
  .object({
    new_password: newPasswordSchema,
    confirm_password: z.string().min(1, 'Repite la nueva contraseña'),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ['confirm_password'],
    message: PASSWORD_MISMATCH,
  })

type ResetValues = z.infer<typeof resetSchema>

function isInvalidToken(error: unknown): boolean {
  return isDomainError(error, PASSWORD_ERRORS.invalidResetToken) || 'token' in validationFieldErrors(error)
}

/**
 * Target of the reset email link (`/reset-password?token=...`). Reachable with or without a
 * session: on success every session is revoked server side, so a signed-in user is signed out
 * here too and everyone lands on /login with a notice.
 */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  // Read once: the token is stripped from the address bar right away (below).
  const [token] = useState(() => searchParams.get('token')?.trim() || null)
  const hasTokenInUrl = searchParams.has('token')

  useEffect(() => {
    // Replace the entry so the secret does not linger in the history or the visible URL.
    if (hasTokenInUrl) navigate({ pathname: location.pathname, search: '' }, { replace: true, state: location.state })
  }, [hasTokenInUrl, location.pathname, location.state, navigate])

  return (
    <AuthCard
      title="Restablecer contraseña"
      description="Elige una contraseña nueva para tu cuenta."
      footer={<Link className="underline underline-offset-2" to="/login">Volver a iniciar sesión</Link>}
    >
      {token === null ? (
        <LinkProblem message="Al enlace le falta su código. Ábrelo de nuevo desde el correo o solicita uno nuevo." />
      ) : (
        <ResetPasswordForm token={token} />
      )}
    </AuthCard>
  )
}

function ResetPasswordForm({ token }: { token: string }) {
  const reset = useResetPassword()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<ResetValues>({ resolver: zodResolver(resetSchema), defaultValues: { new_password: '', confirm_password: '' } })
  const newPassword = useWatch({ control, name: 'new_password' })

  if (isInvalidToken(reset.error)) {
    return <LinkProblem message="El enlace no es válido o expiró." />
  }

  const onSubmit = ({ new_password }: ResetValues) => {
    if (reset.isPending || reset.isSuccess) return
    reset.mutate(
      { token, new_password },
      {
        onSuccess: () => {
          loginNotice.set(PASSWORD_RESET_NOTICE)
          // Sign out first: /login is public-only and would bounce a still signed-in user.
          signOut()
          navigate('/login', { replace: true })
        },
        onError: (error) => {
          if (validationFieldErrors(error).new_password) {
            setError('new_password', { message: 'Usa entre 8 y 128 caracteres' })
          }
        },
      },
    )
  }

  const generalError = reset.error && !validationFieldErrors(reset.error).new_password ? reset.error : null

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <PasswordInput
        label="Nueva contraseña"
        autoComplete="new-password"
        hint={NEW_PASSWORD_HINT}
        error={errors.new_password?.message}
        {...register('new_password')}
      />
      <PasswordStrength password={newPassword} />
      <PasswordInput
        label="Confirmar contraseña"
        autoComplete="new-password"
        error={errors.confirm_password?.message}
        {...register('confirm_password')}
      />
      {generalError && (
        <div className="slide-in">
          <ErrorMessage error={generalError} />
        </div>
      )}
      <Button type="submit" loading={reset.isPending}>
        Guardar contraseña
      </Button>
    </form>
  )
}

/** Missing or rejected token: explain and offer a fresh link. */
function LinkProblem({ message }: { message: string }) {
  return (
    <div className="slide-in flex flex-col gap-4">
      <div role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger-ink">
        {message}
      </div>
      <Link
        to="/forgot-password"
        className="inline-flex items-center justify-center rounded-xl bg-brand px-4.5 py-2.5 text-sm font-semibold text-on-brand shadow-soft transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
      >
        Solicitar un enlace nuevo
      </Link>
    </div>
  )
}
