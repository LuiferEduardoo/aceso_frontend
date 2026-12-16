import { createContext, useContext } from 'react'
import type { User } from '../api/authApi'

/** `loading` while a page load checks the refresh cookie for an existing session. */
export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthState {
  token: string | null
  status: AuthStatus
  isAuthenticated: boolean
  user: User | undefined
  signIn: (token: string) => void
  /** Ends the session locally and on the backend (revokes the refresh cookie). */
  signOut: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
