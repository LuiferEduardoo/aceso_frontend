import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CelebrationContext, type Celebration } from './celebrationContext'
import { burstConfetti } from './confetti'
import { prefersReducedMotion } from './motion'

const TOAST_DURATION_MS = 3500

interface ActiveToast extends Celebration {
  id: number
}

/**
 * Hosts the celebration feedback for the whole app: a confetti burst and a toast.
 * The live region is always mounted so assistive tech announces new toasts politely.
 */
export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ActiveToast | null>(null)
  const nextId = useRef(0)
  const dismissTimer = useRef<number | undefined>(undefined)
  const stopConfetti = useRef<(() => void) | undefined>(undefined)

  const celebrate = useCallback((celebration: Celebration) => {
    if (!prefersReducedMotion()) {
      stopConfetti.current?.()
      stopConfetti.current = burstConfetti()
    }
    nextId.current += 1
    setToast({ ...celebration, id: nextId.current })
    window.clearTimeout(dismissTimer.current)
    dismissTimer.current = window.setTimeout(() => setToast(null), TOAST_DURATION_MS)
  }, [])

  useEffect(
    () => () => {
      window.clearTimeout(dismissTimer.current)
      stopConfetti.current?.()
    },
    [],
  )

  return (
    <CelebrationContext.Provider value={celebrate}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        // Sits above the mobile tab bar; out of the way of pointer input.
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:bottom-8"
      >
        {toast && (
          <div
            key={toast.id}
            className="flex max-w-sm animate-toast-in items-center gap-3 rounded-2xl border border-accent/30 bg-surface-raised py-3 pr-5 pl-3 text-ink shadow-lift motion-reduce:animate-none"
          >
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xl"
            >
              🎉
            </span>
            <span className="flex flex-col">
              <span className="font-bold">{toast.title}</span>
              {toast.description && <span className="text-sm text-ink-muted">{toast.description}</span>}
            </span>
          </div>
        )}
      </div>
    </CelebrationContext.Provider>
  )
}
