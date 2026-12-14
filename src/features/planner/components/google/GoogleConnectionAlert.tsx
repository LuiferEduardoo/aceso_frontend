import { Link } from 'react-router'
import { Notice } from '@/shared/ui'
import { useGoogleStatus } from '../../hooks/useGoogle'
import { GOOGLE_SETTINGS_PATH } from './oauthReturn'

/** Warns that Google Calendar is not linked; silent while loading, on errors and once connected. */
export function GoogleConnectionAlert() {
  const status = useGoogleStatus()
  if (status.data?.connected !== false) return null

  return (
    <Notice tone="warning" className="slide-in flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span>Google Calendar no está conectado.</span>
      <Link to={GOOGLE_SETTINGS_PATH} className="font-bold underline underline-offset-2 hover:no-underline">
        Conectar en Configuraciones
      </Link>
    </Notice>
  )
}
