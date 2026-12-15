import { useEffect, useRef, useState, type ReactNode } from 'react'

interface ModalProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  /**
   * When false, Escape, the backdrop and the header close button do nothing, so the content
   * must offer its own explicit way out (e.g. a one-time secret the user must acknowledge).
   */
  dismissible?: boolean
}

/** Longest exit animation in `index.css` (`.modal[data-closing]`); keep in sync. */
const CLOSE_ANIMATION_MS = 200

/**
 * How long to keep the dialog open so the exit animation plays. A timer (not `animationend`)
 * drives it, so it also works where animations never fire (jsdom, hidden tabs).
 */
function closeDelay(): number {
  const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return reduced ? 0 : CLOSE_ANIMATION_MS
}

/**
 * Native `<dialog>`: bottom sheet on mobile, centered modal from `sm:`.
 * The browser provides focus trapping, Escape handling and an inert backdrop.
 * Children stay mounted until the close animation ends, then unmount so forms reset.
 */
export function Modal({ open, title, onClose, children, dismissible = true }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [rendered, setRendered] = useState(open)
  const [closing, setClosing] = useState(false)

  if (open && !rendered) setRendered(true)
  if (open && closing) setClosing(false)
  if (!open && rendered && !closing) setClosing(true)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
      return
    }
    if (!dialog.open) return
    const timer = window.setTimeout(() => {
      dialog.close()
      setClosing(false)
      setRendered(false)
    }, closeDelay())
    return () => window.clearTimeout(timer)
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      data-closing={closing || undefined}
      // Escape fires `cancel`; let the parent drive state so the close animation runs.
      onCancel={(event) => {
        event.preventDefault()
        if (dismissible) onClose()
      }}
      onClick={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose()
      }}
      className="modal m-0 mt-auto max-h-[90dvh] w-full max-w-none rounded-t-3xl bg-surface-raised p-0 text-ink shadow-lift backdrop:bg-[#1e1712]/55 backdrop:backdrop-blur-[3px] sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {rendered && (
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
            <h2 className="text-lg font-bold">{title}</h2>
            {dismissible && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="-mr-2 flex size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                  className="size-5"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            {children}
          </div>
        </div>
      )}
    </dialog>
  )
}
