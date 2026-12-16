import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { endSession, refreshSession, scheduleTokenRefresh } from '@/shared/api/session'
import { tokenStore } from '@/shared/auth/tokenStore'
import { fetchCurrentUser } from '../api/authApi'
import { AuthContext, type AuthState, type AuthStatus } from '../hooks/authContext'

const ME_KEY = ['auth', 'me'] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const token = useSyncExternalStore(tokenStore.subscribe, tokenStore.get)
  const queryClient = useQueryClient()
  // Without a token in memory (a fresh page load) the refresh cookie may still hold a session.
  const [restoring, setRestoring] = useState(() => tokenStore.get() === null)

  useEffect(() => {
    if (!restoring) return
    let active = true
    void refreshSession().then(() => {
      if (active) setRestoring(false)
    })
    return () => {
      active = false
    }
  }, [restoring])

  // Renew the access token shortly before it expires; rescheduled on every new token.
  useEffect(() => (token === null ? undefined : scheduleTokenRefresh(token)), [token])

  const me = useQuery({
    queryKey: [...ME_KEY, token],
    queryFn: fetchCurrentUser,
    enabled: token !== null,
    staleTime: 5 * 60_000,
  })

  // Drop every cached resource once the session ends (logout or a failed refresh).
  useEffect(() => {
    if (token === null) queryClient.clear()
  }, [token, queryClient])

  const signIn = useCallback((newToken: string) => tokenStore.set(newToken), [])
  const signOut = useCallback(() => endSession(), [])

  const status: AuthStatus = token !== null ? 'authenticated' : restoring ? 'loading' : 'anonymous'

  const value = useMemo<AuthState>(
    () => ({ token, status, isAuthenticated: status === 'authenticated', user: me.data, signIn, signOut }),
    [token, status, me.data, signIn, signOut],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
