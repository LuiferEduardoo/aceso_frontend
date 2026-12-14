import { createContext, useContext } from 'react'

export interface Celebration {
  /** Short headline, read by screen readers. */
  title: string
  /** Optional encouraging line shown under the title. */
  description?: string
}

export type Celebrate = (celebration: Celebration) => void

export const CelebrationContext = createContext<Celebrate | null>(null)

/** Returns `celebrate()`: a confetti burst (skipped under reduced motion) plus an accessible toast. */
export function useCelebrate(): Celebrate {
  const celebrate = useContext(CelebrationContext)
  if (!celebrate) throw new Error('useCelebrate must be used inside <CelebrationProvider>')
  return celebrate
}
