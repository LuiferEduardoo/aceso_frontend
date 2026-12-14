import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CelebrationProvider } from './CelebrationProvider'
import { useCelebrate } from './celebrationContext'

function Trigger() {
  const celebrate = useCelebrate()
  return (
    <button type="button" onClick={() => celebrate({ title: '¡Bien hecho!' })}>
      Celebrar
    </button>
  )
}

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), media: query }))
}

describe('CelebrationProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('bursts confetti and shows a toast that auto-dismisses', () => {
    vi.useFakeTimers()
    mockReducedMotion(false)
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    render(
      <CelebrationProvider>
        <Trigger />
      </CelebrationProvider>,
    )

    act(() => screen.getByRole('button', { name: 'Celebrar' }).click())

    expect(screen.getByRole('status')).toHaveTextContent('¡Bien hecho!')
    // jsdom has no 2D context: the burst degrades to a no-op and leaves no canvas behind.
    expect(getContext).toHaveBeenCalledWith('2d')
    expect(document.querySelector('canvas')).toBeNull()

    act(() => vi.advanceTimersByTime(4000))
    expect(screen.queryByText('¡Bien hecho!')).not.toBeInTheDocument()
  })

  it('skips the confetti under prefers-reduced-motion but keeps the toast', () => {
    mockReducedMotion(true)
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    render(
      <CelebrationProvider>
        <Trigger />
      </CelebrationProvider>,
    )

    act(() => screen.getByRole('button', { name: 'Celebrar' }).click())

    expect(screen.getByText('¡Bien hecho!')).toBeInTheDocument()
    expect(getContext).not.toHaveBeenCalled()
  })
})
