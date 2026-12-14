import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/shared/lib/cn'
import { BrandMark } from '../BrandMark'
import { prefersReducedMotion } from '../celebration/motion'
import { SplashContext, type SplashApi, type SplashPhase, type SplashReadyTargets, type SplashShowOptions } from './splashContext'

/** Shortest time the splash stays up with full motion (so it never just flickers). */
const MIN_VISIBLE_MS = 700
/** Longest wait for the app before revealing anyway (slow network, unknown route). */
const MAX_VISIBLE_MS = 2500
/** Reduced motion: only paint the static logo when loading takes longer than this. */
const REDUCED_PAINT_DELAY_MS = 200
const COVER_MS = 280
const MORPH_IN_MS = 600
const MORPH_OUT_MS = 520
const SCENE_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'

type Motion = 'full' | 'reduced'

interface Run {
  motion: Motion
  from: DOMRect | null
  onCovered: () => void
  covered: boolean
  minElapsed: boolean
  ready: SplashReadyTargets | null
  revealing: boolean
  timers: ReturnType<typeof setTimeout>[]
}

/** Full motion needs `matchMedia` and the Web Animations API (jsdom has neither). */
function splashMotion(): Motion {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'reduced'
  if (typeof Element.prototype.animate !== 'function') return 'reduced'
  return prefersReducedMotion() ? 'reduced' : 'full'
}

/** Translate + scale that puts the box `to` onto the box `from` (both viewport rects). */
function flipTransform(from: DOMRect, to: DOMRect): string {
  const dx = from.left + from.width / 2 - (to.left + to.width / 2)
  const dy = from.top + from.height / 2 - (to.top + to.height / 2)
  return `translate(${dx}px, ${dy}px) scale(${from.width / to.width})`
}

function visibleRect(element: HTMLElement | null | undefined): DOMRect | null {
  const rect = element?.getBoundingClientRect()
  return rect && rect.width > 0 && rect.height > 0 ? rect : null
}

/**
 * Full-screen logo splash bridging sign-in and the app. It lives above the router so it
 * survives the route change: `show()` covers the screen, the caller navigates in `onCovered`,
 * and the app shell calls `markReady()` once mounted. The page underneath is `inert` meanwhile.
 */
export function SplashProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<SplashPhase>('idle')
  const [painted, setPainted] = useState(false)
  const [drawLeaf, setDrawLeaf] = useState(false)
  const runRef = useRef<Run | null>(null)
  const pendingFocus = useRef<HTMLElement | null>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const logoRef = useRef<HTMLDivElement>(null)
  const extrasRef = useRef<HTMLDivElement>(null)

  const finish = useCallback(() => {
    const run = runRef.current
    if (!run) return
    run.timers.forEach(clearTimeout)
    runRef.current = null
    pendingFocus.current = run.ready?.focus ?? null
    setPhase('idle')
    setPainted(false)
  }, [])

  const tryReveal = useCallback((force = false) => {
    const run = runRef.current
    if (!run || !run.covered || run.revealing) return
    if (!force && !(run.ready && run.minElapsed)) return
    run.revealing = true
    setPhase('revealing')
  }, [])

  const cover = useCallback(() => {
    const run = runRef.current
    if (!run || run.covered) return
    run.covered = true
    setPhase('covered')
    run.onCovered()
    tryReveal()
  }, [tryReveal])

  const show = useCallback(
    ({ from = null, onCovered }: SplashShowOptions) => {
      if (runRef.current) return
      const motion = splashMotion()
      const run: Run = { motion, from, onCovered, covered: false, minElapsed: motion === 'reduced', ready: null, revealing: false, timers: [] }
      runRef.current = run
      if (motion === 'full') {
        run.timers.push(setTimeout(() => {
          run.minElapsed = true
          tryReveal()
        }, MIN_VISIBLE_MS))
      } else {
        run.timers.push(setTimeout(() => setPainted(true), REDUCED_PAINT_DELAY_MS))
      }
      run.timers.push(setTimeout(() => tryReveal(true), MAX_VISIBLE_MS))
      setDrawLeaf(motion === 'full' && from === null)
      setPainted(motion === 'full')
      setPhase('covering')
    },
    [tryReveal],
  )

  const markReady = useCallback(
    (targets: SplashReadyTargets) => {
      const run = runRef.current
      if (!run) return
      run.ready = targets
      tryReveal()
    },
    [tryReveal],
  )

  // Enter: the overlay fades in while the logo morphs out of the screen's own logo.
  useLayoutEffect(() => {
    const run = runRef.current
    if (phase !== 'covering' || !run) return
    const overlay = overlayRef.current
    const logo = logoRef.current
    if (run.motion === 'reduced' || !overlay || !logo) {
      cover()
      return
    }
    const target = logo.getBoundingClientRect()
    const fade = overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: COVER_MS, easing: 'ease-out' })
    if (run.from) logo.animate([{ transform: flipTransform(run.from, target) }, { transform: 'none' }], { duration: MORPH_IN_MS, easing: SCENE_EASE })
    else logo.animate([{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' })
    extrasRef.current?.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], {
      duration: 320,
      delay: 380,
      easing: 'ease-out',
      fill: 'backwards',
    })
    fade.onfinish = cover
    // No cancel on cleanup: the morph keeps running into `covered`; the exit (or unmount) ends it.
    return () => {
      fade.onfinish = null
    }
  }, [phase, cover])

  // Exit: the logo flies into the shell's logo (or shrinks away) while the overlay fades out.
  useLayoutEffect(() => {
    const run = runRef.current
    if (phase !== 'revealing' || !run) return
    const overlay = overlayRef.current
    const logo = logoRef.current
    if (run.motion === 'reduced' || !overlay || !logo) {
      finish()
      return
    }
    // Settle anything still running from the enter (e.g. a forced early reveal).
    for (const element of [overlay, logo, extrasRef.current]) element?.getAnimations().forEach((animation) => animation.cancel())
    const current = logo.getBoundingClientRect()
    const target = visibleRect(run.ready?.logo)
    const fly = target
      ? logo.animate([{ transform: 'none' }, { transform: flipTransform(target, current) }], { duration: MORPH_OUT_MS, easing: SCENE_EASE, fill: 'forwards' })
      : logo.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0.85)', opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards' })
    const extras = extrasRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' })
    const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 120, easing: 'ease-out', fill: 'forwards' })
    let done = false
    Promise.all([fly.finished, fade.finished]).then(() => {
      if (!done) finish()
    }, () => {})
    return () => {
      done = true
      fly.cancel()
      fade.cancel()
      extras?.cancel()
    }
  }, [phase, finish])

  // Focus the app once `inert` is gone.
  useEffect(() => {
    if (phase !== 'idle' || !pendingFocus.current) return
    pendingFocus.current.focus({ preventScroll: true })
    pendingFocus.current = null
  }, [phase])

  useEffect(() => () => runRef.current?.timers.forEach(clearTimeout), [])

  const api = useMemo<SplashApi>(() => ({ phase, show, markReady }), [phase, show, markReady])
  const active = phase !== 'idle'

  return (
    <SplashContext.Provider value={api}>
      <div className="contents" inert={active}>
        {children}
      </div>
      {active &&
        createPortal(
          <div
            ref={overlayRef}
            role="status"
            aria-busy="true"
            data-phase={phase}
            className={cn(
              'splash fixed inset-0 z-[100] flex flex-col items-center justify-center bg-surface',
              !painted && 'opacity-0',
            )}
          >
            <span className="sr-only">Cargando…</span>
            <div ref={logoRef}>
              <BrandMark className="splash-logo size-24 rounded-[2rem]" drawIn={drawLeaf} />
            </div>
            <div ref={extrasRef} aria-hidden="true" className="mt-5 flex flex-col items-center gap-3">
              <span className="text-xl font-extrabold tracking-tight text-brand-ink">Aceso</span>
              <span className="splash-shimmer relative h-1 w-16 overflow-hidden rounded-full bg-surface-strong" />
            </div>
          </div>,
          document.body,
        )}
    </SplashContext.Provider>
  )
}
