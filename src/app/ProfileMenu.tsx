import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/features/auth'
import { cn } from '@/shared/lib/cn'
import { settingsIcon } from './navigation'

const MENU_ROW =
  'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted [&>svg]:size-5'

/** Avatar button with a dropdown holding the user email, the settings link and sign-out. */
export function ProfileMenu() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const initial = user?.email.charAt(0).toUpperCase()

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeWithEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeWithEscape)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Abrir menú de perfil"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="flex size-11 items-center justify-center rounded-full border-2 border-brand-line bg-brand-soft text-base font-extrabold text-brand-ink transition-colors hover:border-brand"
      >
        {initial ?? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="size-6"
          >
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" />
          </svg>
        )}
      </button>

      {/*
        Always mounted so it can fade/scale out too. Inline `visibility` (whose transition flips only
        after the fade) plus `inert` keep the closed menu out of the tab order and accessibility tree.
      */}
      <div
        id={menuId}
        inert={!open}
        style={{ visibility: open ? 'visible' : 'hidden' }}
        className={cn(
          'absolute top-[calc(100%+0.5rem)] right-0 z-40 w-64 origin-top-right rounded-2xl border border-line bg-surface-raised p-2 shadow-lift transition-[opacity,scale,translate,visibility] duration-200 ease-out motion-reduce:transition-none',
          open ? 'translate-y-0 scale-100 opacity-100' : '-translate-y-1 scale-95 opacity-0',
        )}
      >
        {user?.email && (
          <div className="border-b border-line px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-ink">{user.email}</p>
          </div>
        )}
        <div className="mt-2 border-b border-line pb-2">
          <Link to="/settings" onClick={() => setOpen(false)} className={MENU_ROW}>
            {settingsIcon}
            Configuraciones
          </Link>
        </div>
        <div className="mt-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              signOut()
            }}
            className={MENU_ROW}
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  )
}
