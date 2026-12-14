import { useOutletContext } from 'react-router'
import { prefersReducedMotion } from '@/shared/ui/celebration'

/** Length of the post-login celebration before the splash takes over (card exit + sun/bloom). */
export const LOGIN_SUCCESS_MS = 560

/**
 * How long to hold the success state before navigating. Zero when motion is reduced or
 * `matchMedia` is unavailable (e.g. jsdom), so navigation then happens immediately.
 */
export function loginSuccessDelay(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 0
  return prefersReducedMotion() ? 0 : LOGIN_SUCCESS_MS
}

export interface AuthOutletContext {
  /** Lets a page make the brand illustration celebrate (sun rises, sprout blooms). */
  setCelebrating: (celebrating: boolean) => void
  /** Viewport rect of the visible Aceso logo (brand panel or mobile header), for the splash morph. */
  logoRect: () => DOMRect | null
}

const noop = () => {}
const noRect = () => null

/** Outlet context from `AuthLayout`; a no-op fallback keeps pages renderable on their own. */
export function useAuthScene(): AuthOutletContext {
  return useOutletContext<AuthOutletContext | undefined>() ?? { setCelebrating: noop, logoRect: noRect }
}
