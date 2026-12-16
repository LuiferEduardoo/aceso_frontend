import { BrandMark } from '@/shared/ui'

/** Full-screen placeholder while a page load restores the session from the refresh cookie. */
export function SessionPending() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-surface"
    >
      <span className="sr-only">Recuperando tu sesión…</span>
      <BrandMark className="size-24 rounded-[2rem]" />
      <div aria-hidden="true" className="mt-5 flex flex-col items-center gap-3">
        <span className="text-xl font-extrabold tracking-tight text-brand-ink">Aceso</span>
        <span className="splash-shimmer relative h-1 w-16 overflow-hidden rounded-full bg-surface-strong" />
      </div>
    </div>
  )
}
