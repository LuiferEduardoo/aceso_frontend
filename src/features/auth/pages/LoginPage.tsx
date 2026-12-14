import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Notice } from '@/shared/ui'
import { AuthCard } from '../components/AuthCard'
import { AuthForm, type AuthFormValues } from '../components/AuthForm'
import { loginSuccessDelay, useAuthScene } from '../components/authScene'
import { useAuth } from '../hooks/authContext'
import { useLogin } from '../hooks/useAuthMutations'
import { useEnterApp } from '../hooks/useEnterApp'
import { loginNotice } from '../loginNotice'

export function LoginPage() {
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/gym'
  const login = useLogin()
  const { signIn } = useAuth()
  const { setCelebrating } = useAuthScene()
  const enterApp = useEnterApp()
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [succeeded, setSucceeded] = useState(false)
  // Left by a password reset/change ("sign in with your new password"); read once per visit.
  const [notice] = useState(loginNotice.take)
  // Sign-in waiting for the success animation; flushed early if the page unmounts. Afterwards
  // `enterApp` hands over to the splash, which stores the token and navigates.
  const pendingSignIn = useRef<{ timer: ReturnType<typeof setTimeout>; token: string } | null>(null)

  useEffect(
    () => () => {
      const pending = pendingSignIn.current
      if (!pending) return
      clearTimeout(pending.timer)
      signIn(pending.token)
    },
    [signIn],
  )

  const handleSubmit = (values: AuthFormValues) => {
    if (login.isPending || succeeded) return
    login.mutate(values, {
      onError: () => setFailedAttempts((count) => count + 1),
      onSuccess: ({ access_token }) => {
        const finish = () => {
          pendingSignIn.current = null
          enterApp(access_token, from)
        }
        const delay = loginSuccessDelay()
        setSucceeded(true)
        if (delay === 0) return finish()
        setCelebrating(true)
        pendingSignIn.current = { timer: setTimeout(finish, delay), token: access_token }
      },
    })
  }

  return (
    <AuthCard
      title="Iniciar sesión"
      failedAttempts={failedAttempts}
      succeeded={succeeded}
      footer={<>¿Aún no tienes cuenta? <Link className="underline underline-offset-2" to="/register">Crea una</Link></>}
    >
      {notice && <Notice className="mb-5">{notice}</Notice>}
      <AuthForm
        mode="login"
        pending={login.isPending}
        error={login.error}
        failedAttempts={failedAttempts}
        succeeded={succeeded}
        onSubmit={handleSubmit}
      />
    </AuthCard>
  )
}
