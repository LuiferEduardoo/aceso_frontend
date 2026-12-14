import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router'
import { useAuth } from '@/features/auth'

/** Renders child routes only with a session; otherwise sends the user to /login. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/**
 * Keeps signed-in users away from the login/register/forgot screens. Passes the parent outlet
 * context (the auth scene from `AuthLayout`) through to the pages.
 */
export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth()
  const context = useOutletContext()
  return isAuthenticated ? <Navigate to="/gym" replace /> : <Outlet context={context} />
}
