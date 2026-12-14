import { Component, type RefObject } from 'react'
import { prefersReducedMotion } from '@/shared/ui/celebration'

export type AuthScene = 'login' | 'register' | 'forgot' | 'reset'

/** How far a scene sits from login; without a glide the form slides forward or back by it. */
const SCENE_DEPTH: Record<AuthScene, number> = { login: 0, register: 1, forgot: 1, reset: 2 }

/** One timeline for the whole scene change: panel glide, text, illustration (see index.css). */
export const SCENE_SWAP_MS = 700
const SCENE_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'

export interface AuthSceneTargets {
  /** Positioned container; the outgoing form ghost is attached to it. */
  stage: RefObject<HTMLElement | null>
  brand: RefObject<HTMLElement | null>
  column: RefObject<HTMLElement | null>
  content: RefObject<HTMLElement | null>
}

interface Snapshot {
  brand: DOMRect | null
  column: DOMRect | null
  ghost: HTMLElement | null
}

function canAnimate(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  if (typeof Element.prototype.animate !== 'function') return false
  return !prefersReducedMotion()
}

function visibleRect(element: HTMLElement | null): DOMRect | null {
  const rect = element?.getBoundingClientRect()
  return rect && rect.width > 0 ? rect : null
}

/**
 * Freezes the outgoing form as an inert, unlabelled copy at its current position, so it can
 * fade out while the incoming page (already rendered by the router) fades in.
 */
function cloneGhost(content: HTMLElement, stage: HTMLElement): HTMLElement {
  const rect = content.getBoundingClientRect()
  const stageRect = stage.getBoundingClientRect()
  const ghost = content.cloneNode(true) as HTMLElement
  for (const element of [ghost, ...ghost.querySelectorAll<HTMLElement>('[id], [name], [for]')]) {
    element.removeAttribute('id')
    element.removeAttribute('name')
    element.removeAttribute('for')
  }
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  // `auth-ghost` freezes any CSS animation the copy would otherwise replay (shake, pops).
  ghost.className = 'auth-ghost'
  Object.assign(ghost.style, {
    position: 'absolute',
    left: `${rect.left - stageRect.left}px`,
    top: `${rect.top - stageRect.top}px`,
    width: `${rect.width}px`,
    margin: '0',
    pointerEvents: 'none',
    zIndex: '1',
    opacity: getComputedStyle(content).opacity,
  })
  return ghost
}

/**
 * Choreographs the scene change between auth routes (login, register, forgot, reset). Renders nothing: it measures the layout
 * right before React commits the new scene (`getSnapshotBeforeUpdate`) and animates from there
 * (FLIP), so the resting layout is always the real grid order with no transform left behind.
 *
 * - lg+, sides swap (login <-> register): brand panel and form column glide past each other; the old form fades out early and
 *   the new one fades in late, so a half-swapped form is never visible.
 * - below lg, or same side (login <-> forgot/reset): the form content cross-fades with a short slide.
 * - reduced motion / no Web Animations (jsdom): nothing runs; the layout jumps.
 */
export class AuthSceneTransition extends Component<{ scene: AuthScene; targets: AuthSceneTargets }> {
  private animations: Animation[] = []
  private ghost: HTMLElement | null = null

  getSnapshotBeforeUpdate(previous: { scene: AuthScene }): Snapshot | null {
    if (previous.scene === this.props.scene || !canAnimate()) return null
    const { stage, brand, column, content } = this.props.targets
    // Visual rects (transforms included), so an interrupted swap continues from where it is.
    return {
      brand: visibleRect(brand.current),
      column: visibleRect(column.current),
      ghost: content.current && stage.current ? cloneGhost(content.current, stage.current) : null,
    }
  }

  componentDidUpdate(previous: { scene: AuthScene }, _state: unknown, snapshot: Snapshot | null) {
    if (!snapshot) return
    this.stop()
    const { stage, brand, column, content } = this.props.targets
    const forward = SCENE_DEPTH[this.props.scene] > SCENE_DEPTH[previous.scene]

    const brandNow = visibleRect(brand.current)
    const columnNow = visibleRect(column.current)
    // Only scenes on opposite sides glide; same-side scenes (login <-> forgot) just cross-fade.
    const swapping = Boolean(
      snapshot.brand && brandNow && snapshot.column && columnNow && Math.abs(snapshot.brand.left - brandNow.left) > 1,
    )
    // Direction the form travels: when gliding where its column goes, otherwise "forward/back".
    const travel = swapping ? Math.sign(columnNow!.left - snapshot.column!.left) || 1 : forward ? -1 : 1

    if (snapshot.ghost && stage.current) {
      const ghost = snapshot.ghost
      stage.current.appendChild(ghost)
      this.ghost = ghost
      const fadeOut = ghost.animate(
        [{ transform: 'none' }, { opacity: 0, transform: `translateX(${travel * (swapping ? 28 : 14)}px)` }],
        { duration: swapping ? 200 : 160, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
      )
      fadeOut.onfinish = () => this.removeGhost()
      this.animations.push(fadeOut)
    }

    if (swapping) {
      const glide = { duration: SCENE_SWAP_MS, easing: SCENE_EASE }
      this.animations.push(
        brand.current!.animate([{ transform: `translateX(${snapshot.brand!.left - brandNow!.left}px)` }, { transform: 'none' }], glide),
        column.current!.animate([{ transform: `translateX(${snapshot.column!.left - columnNow!.left}px)` }, { transform: 'none' }], glide),
      )
    }

    if (content.current) {
      this.animations.push(
        content.current.animate(
          swapping
            ? [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }]
            : [{ opacity: 0, transform: `translateX(${travel * -16}px)` }, { opacity: 1, transform: 'none' }],
          swapping
            ? { duration: 300, delay: 400, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }
            : { duration: 320, delay: 90, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' },
        ),
      )
    }
  }

  componentWillUnmount() {
    this.stop()
  }

  private stop() {
    for (const animation of this.animations) animation.cancel()
    this.animations = []
    this.removeGhost()
  }

  private removeGhost() {
    this.ghost?.remove()
    this.ghost = null
  }

  render() {
    return null
  }
}
