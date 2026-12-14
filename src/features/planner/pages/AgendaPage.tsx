import { Navigate, useLocation } from 'react-router'
import { AgendaContainer } from '../components/agenda/AgendaContainer'
import { GoogleConnectionAlert } from '../components/google/GoogleConnectionAlert'
import { GOOGLE_SETTINGS_PATH, isGoogleOAuthReturn } from '../components/google/oauthReturn'

export function AgendaPage() {
  const { search } = useLocation()
  // The backend's OAuth callback lands here; hand the result to the settings page.
  if (isGoogleOAuthReturn(new URLSearchParams(search))) {
    return <Navigate to={{ pathname: GOOGLE_SETTINGS_PATH, search }} replace />
  }

  return (
    <div className="flex flex-col gap-4">
      <GoogleConnectionAlert />
      <AgendaContainer />
    </div>
  )
}
