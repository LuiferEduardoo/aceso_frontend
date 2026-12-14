import { useMutation } from '@tanstack/react-query'
import { login, register, type Credentials } from '../api/authApi'

/**
 * Exchanges credentials for a token. Does not sign in by itself: the login page stores the
 * token after its success animation, because signing in immediately makes `PublicOnlyRoute`
 * redirect away mid-animation.
 */
export function useLogin() {
  return useMutation({ mutationFn: login })
}

/**
 * Registers the account and logs in with the same credentials. Like `useLogin`, the page stores
 * the token (behind the splash) so `PublicOnlyRoute` does not redirect away first.
 */
export function useRegister() {
  return useMutation({
    mutationFn: async (credentials: Credentials) => {
      await register(credentials)
      return login(credentials)
    },
  })
}
