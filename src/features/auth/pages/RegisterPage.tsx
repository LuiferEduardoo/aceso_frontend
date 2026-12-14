import { Link } from 'react-router'
import { AuthCard } from '../components/AuthCard'
import { AuthForm } from '../components/AuthForm'
import { useRegister } from '../hooks/useAuthMutations'
import { useEnterApp } from '../hooks/useEnterApp'

export function RegisterPage() {
  const registration = useRegister()
  const enterApp = useEnterApp()

  return (
    <AuthCard title="Crear cuenta" footer={<>¿Ya tienes cuenta? <Link className="underline underline-offset-2" to="/login">Inicia sesión</Link></>}>
      <AuthForm
        mode="register"
        pending={registration.isPending}
        error={registration.error}
        onSubmit={(values) => {
          if (registration.isPending || registration.isSuccess) return
          registration.mutate(values, { onSuccess: ({ access_token }) => enterApp(access_token, '/gym') })
        }}
      />
    </AuthCard>
  )
}
