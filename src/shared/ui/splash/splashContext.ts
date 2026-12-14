import { createContext, useContext } from 'react'

/**
 * `covering`: the splash is fading in over the current screen.
 * `covered`: the screen is hidden; the app route loads underneath.
 * `revealing`: the app is ready and the splash is leaving.
 */
export type SplashPhase = 'idle' | 'covering' | 'covered' | 'revealing'

export interface SplashShowOptions {
  /** Rect of the logo on the current screen; the splash logo morphs out of it when given. */
  from?: DOMRect | null
  /** Runs once the screen is fully covered: navigate to the app here. */
  onCovered: () => void
}

export interface SplashReadyTargets {
  /** Logo in the app shell the splash logo flies into on exit (ignored when not visible). */
  logo?: HTMLElement | null
  /** Element focused once the splash is gone. */
  focus?: HTMLElement | null
}

export interface SplashApi {
  phase: SplashPhase
  show: (options: SplashShowOptions) => void
  /** Called by the app shell once it has mounted (its route chunk is loaded by then). */
  markReady: (targets: SplashReadyTargets) => void
}

/** Without a provider the splash is skipped: `show` covers "instantly". */
export const SplashContext = createContext<SplashApi>({
  phase: 'idle',
  show: ({ onCovered }) => onCovered(),
  markReady: () => {},
})

export function useSplash(): SplashApi {
  return useContext(SplashContext)
}
