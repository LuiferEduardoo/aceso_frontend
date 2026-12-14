import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button, Card, ErrorMessage, PasswordInput } from '@/shared/ui'
import { PASSWORD_ERRORS } from '../api/authApi'
import { useAuth } from '../hooks/authContext'
import { useChangePassword } from '../hooks/usePasswordMutations'
import { loginNotice } from '../loginNotice'
import { isDomainError, NEW_PASSWORD_HINT, newPasswordSchema, PASSWORD_MISMATCH, validationFieldErrors } from './passwordFields'
import { PasswordStrength } from './PasswordStrength'

const PASSWORD_CHANGED_NOTICE = 'Contraseña cambiada. Inicia sesión de nuevo.'
const WRONG_CURRENT = 'La contraseña actual no es correcta.'
const SAME_PASSWORD = 'La nueva contraseña debe ser distinta de la actual.'

const changeSchema = z
  .object({
    current_password: z.string().min(1, 'Introduce tu contraseña actual').max(128, 'Usa como máximo 128 caracteres'),
    new_password: newPasswordSchema,
    confirm_password: z.string().min(1, 'Repite la nueva contraseña'),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ['confirm_password'],
    message: PASSWORD_MISMATCH,
  })
  .refine((values) => values.current_password === '' || values.new_password !== values.current_password, {
    path: ['new_password'],
    message: SAME_PASSWORD,
  })

type ChangeValues = z.infer<typeof changeSchema>

/**
 * "Seguridad" card for the settings page. A successful change revokes every access token,
 * this one included, so it signs out locally; the `ProtectedRoute` redirect then lands on
 * /login, where the notice asks to sign in with the new password.
 */
export function ChangePasswordCard() {
  const change = useChangePassword()
  const { signOut } = useAuth()
  const [failedAttempts, setFailedAttempts] = useState(0)
  const {
    register,
    handleSubmit,
    control,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<ChangeValues>({
    resolver: zodResolver(changeSchema),
    defaultValues: { current_password: '', new_password: '', confirm_password: '' },
  })
  const newPassword = useWatch({ control, name: 'new_password' })
  const shakePhase = failedAttempts === 0 ? undefined : failedAttempts % 2 === 1 ? 'a' : 'b'

  const onSubmit = ({ current_password, new_password }: ChangeValues) => {
    if (change.isPending || change.isSuccess) return
    change.mutate(
      { current_password, new_password },
      {
        onSuccess: () => {
          loginNotice.set(PASSWORD_CHANGED_NOTICE)
          signOut()
        },
        onError: (error) => {
          const fieldErrors = validationFieldErrors(error)
          if (isDomainError(error, PASSWORD_ERRORS.wrongCurrentPassword)) {
            setError('current_password', { message: WRONG_CURRENT })
            setFailedAttempts((count) => count + 1)
            setFocus('current_password', { shouldSelect: true })
          } else if (isDomainError(error, PASSWORD_ERRORS.samePassword)) {
            setError('new_password', { message: SAME_PASSWORD })
          } else if (fieldErrors.new_password) {
            setError('new_password', { message: 'Usa entre 8 y 128 caracteres' })
          }
        },
      },
    )
  }

  const handled =
    isDomainError(change.error, PASSWORD_ERRORS.wrongCurrentPassword) ||
    isDomainError(change.error, PASSWORD_ERRORS.samePassword) ||
    Boolean(validationFieldErrors(change.error).new_password)

  return (
    <Card title="Seguridad" data-shake={failedAttempts} data-shake-phase={shakePhase}>
      <form onSubmit={handleSubmit(onSubmit)} aria-label="Cambiar contraseña" className="flex max-w-md flex-col gap-4" noValidate>
        <PasswordInput
          label="Contraseña actual"
          autoComplete="current-password"
          error={errors.current_password?.message}
          {...register('current_password')}
        />
        <PasswordInput
          label="Nueva contraseña"
          autoComplete="new-password"
          hint={NEW_PASSWORD_HINT}
          error={errors.new_password?.message}
          {...register('new_password')}
        />
        <PasswordStrength password={newPassword} />
        <PasswordInput
          label="Confirmar nueva contraseña"
          autoComplete="new-password"
          error={errors.confirm_password?.message}
          {...register('confirm_password')}
        />
        {change.error && !handled && <ErrorMessage error={change.error} />}
        <p className="text-sm text-ink-muted">
          Al cambiarla se cerrarán todas tus sesiones, también esta, y tendrás que iniciar sesión de nuevo con la nueva contraseña.
        </p>
        <Button type="submit" loading={change.isPending} className="self-start">
          Cambiar contraseña
        </Button>
      </form>
    </Card>
  )
}
