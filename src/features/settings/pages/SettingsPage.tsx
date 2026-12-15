import { ApiKeysCard } from '@/features/api-keys'
import { ChangePasswordCard, useAuth } from '@/features/auth'
import { GarminPanel } from '@/features/health'
import { GoogleCalendarPanel, GoogleOAuthReturnNotice } from '@/features/planner'
import { Card, PageHeader } from '@/shared/ui'

/** App-level settings: account details, password, API keys and third-party integrations. */
export function SettingsPage() {
  const { user } = useAuth()

  return (
    <>
      <PageHeader title="Configuraciones" description="Tu cuenta, tus accesos y las integraciones de Aceso." />
      <div className="flex flex-col gap-4">
        <Card title="Cuenta">
          <dl className="flex flex-col gap-1">
            <dt className="text-sm font-semibold text-ink-muted">Correo electrónico</dt>
            <dd className="truncate text-base font-semibold text-ink">{user?.email ?? '—'}</dd>
          </dl>
        </Card>
        <ChangePasswordCard />
        <ApiKeysCard />
        <Card title="Integraciones">
          <div className="flex flex-col gap-4">
            <GoogleOAuthReturnNotice />
            <GoogleCalendarPanel className="bg-surface shadow-none" />
            <GarminPanel className="bg-surface shadow-none" />
          </div>
        </Card>
      </div>
    </>
  )
}
