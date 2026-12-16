import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router'
import { useAuth } from '@/features/auth'
import { SessionPending } from './SessionPending'

/** Renders child routes only with a session; otherwise sends the user to /login. */
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <SessionPending />
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/**
 * Keeps signed-in users away from the login/register/forgot screens. Passes the parent outlet
 * context (the auth scene from `AuthLayout`) through to the pages.
 */
export function PublicOnlyRoute() {
  const { status } = useAuth()
  const context = useOutletContext()
  if (status === 'loading') return <SessionPending />
  return status === 'authenticated' ? <Navigate to="/gym" replace /> : <Outlet context={context} />
}
