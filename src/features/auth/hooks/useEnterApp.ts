import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { useSplash } from '@/shared/ui/splash'
import { useAuthScene } from '../components/authScene'
import { useAuth } from './authContext'

/**
 * Signs in behind the logo splash: the splash covers the auth screen (morphing out of its logo),
 * then the token is stored and the app route opened underneath. Calling it again while a
 * sign-in is pending does nothing, and a token is still stored if the page unmounts first.
 */
export function useEnterApp() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const { show } = useSplash()
  const { logoRect } = useAuthScene()
  const pendingToken = useRef<string | null>(null)

  useEffect(
    () => () => {
      if (pendingToken.current === null) return
      signIn(pendingToken.current)
      pendingToken.current = null
    },
    [signIn],
  )

  return useCallback(
    (token: string, to: string) => {
      if (pendingToken.current !== null) return
      pendingToken.current = token
      show({
        from: logoRect(),
        onCovered: () => {
          const pending = pendingToken.current
          if (pending === null) return
          pendingToken.current = null
          signIn(pending)
          navigate(to, { replace: true })
        },
      })
    },
    [logoRect, navigate, show, signIn],
  )
}
