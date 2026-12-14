import { useEffect, useRef, useState, type RefObject } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { BrandMark } from '@/shared/ui/BrandMark'
import { useSplash } from '@/shared/ui/splash'
import { NAV_SECTIONS, sectionForPath, type NavItem, type NavSection, type SectionId } from './navigation'
import { ProfileMenu } from './ProfileMenu'

/**
 * One layout for both form factors:
 *   - mobile: fixed bottom tab bar with the current section's pages;
 *   - `lg:` and up: sticky, collapsible sidebar with every section as an expandable group.
 * On mobile the header's section select switches sections.
 */
export function AppShell() {
  const { pathname } = useLocation()
  const { phase, markReady } = useSplash()
  const logoRef = useRef<HTMLSpanElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  // Mounting means the route chunk is loaded: the sign-in splash may reveal the app now.
  useEffect(() => markReady({ logo: logoRef.current, focus: mainRef.current }), [markReady])
  // Under the splash the page waits; its enter animation plays as the splash reveals it.
  const covered = phase === 'covering' || phase === 'covered'

  return (
    <div className="min-h-dvh bg-surface text-ink lg:flex">
      <SidebarNav logoRef={logoRef} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-line/70 bg-surface/85 px-4 backdrop-blur-md sm:px-6">
          {/* Desktop switches sections from the sidebar groups. */}
          <div className="min-w-0 flex-1 lg:hidden">
            <SectionSwitch />
          </div>
          <div className="ml-auto">
            <ProfileMenu />
          </div>
        </header>
        {/* Bottom padding clears the mobile tab bar (min-h-14 + border + safe area). */}
        <main ref={mainRef} tabIndex={-1} className="w-full flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none lg:pb-8">
          {/* Keyed on the pathname so each page fades/slides in (search-param changes do not remount). */}
          <div key={pathname} className={cn(!covered && 'page-enter', 'mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8')}>
            <Outlet />
          </div>
        </main>
      </div>

      <TabBar />
    </div>
  )
}

function SectionSwitch() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const current = sectionForPath(pathname)

  return (
    <label className="block max-w-64">
      <span className="sr-only">Sección</span>
      <span className="relative block">
        <select
          aria-label="Cambiar sección"
          // App-level pages (e.g. /settings) belong to no section: show a placeholder instead.
          value={current?.id ?? ''}
          onChange={(event) => {
            const next = NAV_SECTIONS.find((section) => section.id === event.target.value)
            if (next) navigate(next.root)
          }}
          className="min-h-11 w-full appearance-none truncate rounded-xl border border-line-strong bg-surface-raised py-2 pr-10 pl-3.5 text-sm font-bold text-ink shadow-soft focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {!current && (
            <option value="" disabled>
              Elige una sección
            </option>
          )}
          {NAV_SECTIONS.map((section) => (
            <option key={section.id} value={section.id}>
              {section.label}
            </option>
          ))}
        </select>
        <ChevronIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
      </span>
    </label>
  )
}

function SidebarNav({ logoRef }: { logoRef: RefObject<HTMLSpanElement | null> }) {
  const { pathname } = useLocation()
  const current = sectionForPath(pathname)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const currentId = current?.id
  const [openGroups, setOpenGroups] = useState<ReadonlySet<SectionId>>(
    () => new Set(currentId ? [currentId] : []),
  )
  // Entering another section (links, URL) opens its group without closing the others;
  // app-level pages (no section) leave the groups as they are.
  const [lastSection, setLastSection] = useState(currentId)
  if (lastSection !== currentId) {
    setLastSection(currentId)
    if (currentId) setOpenGroups((groups) => new Set(groups).add(currentId))
  }

  const toggleGroup = (id: SectionId) => {
    if (isCollapsed) {
      setIsCollapsed(false)
      setOpenGroups((groups) => new Set(groups).add(id))
      return
    }
    setOpenGroups((groups) => {
      const next = new Set(groups)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <aside
      className={cn(
        'hidden shrink-0 overflow-hidden border-r border-line bg-surface-raised transition-[width] duration-300 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col',
        isCollapsed ? 'w-20' : 'w-64',
      )}
    >
      {/* Fixed left padding keeps the logo still while the width animates (centered at w-20). */}
      <div className="flex min-h-20 items-center gap-2 overflow-hidden pr-3 pl-[1.375rem]">
        <p className="flex min-w-0 flex-1 items-center gap-2.5 text-xl font-extrabold tracking-tight text-brand-ink">
          <BrandMark ref={logoRef} className="size-9 rounded-xl" />
          <span className={cn('truncate', fadeLabel(isCollapsed))}>Aceso</span>
        </p>
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            aria-label="Contraer menú lateral"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink motion-safe:animate-[fade-in_200ms_ease-out]"
          >
            <PanelIcon className="size-5" />
          </button>
        )}
      </div>

      {isCollapsed && (
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          aria-label="Desplegar menú lateral"
          className="mx-auto mb-3 flex size-11 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-surface-muted motion-safe:animate-[fade-in_200ms_ease-out]"
        >
          <PanelIcon className="size-5" />
        </button>
      )}

      <nav aria-label="Principal" className="flex flex-1 flex-col overflow-y-auto px-3 pb-4">
        <ul className="flex flex-col gap-1">
          {NAV_SECTIONS.map((section) => (
            <SidebarGroup
              key={section.id}
              section={section}
              isActive={section.id === currentId}
              isOpen={!isCollapsed && openGroups.has(section.id)}
              isCollapsed={isCollapsed}
              onToggle={() => toggleGroup(section.id)}
            />
          ))}
        </ul>
      </nav>
    </aside>
  )
}

interface SidebarGroupProps {
  section: NavSection
  isActive: boolean
  isOpen: boolean
  isCollapsed: boolean
  onToggle: () => void
}

function SidebarGroup({ section, isActive, isOpen, isCollapsed, onToggle }: SidebarGroupProps) {
  const listId = `sidebar-section-${section.id}`
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-label={isCollapsed ? `Desplegar ${section.label}` : undefined}
        title={isCollapsed ? section.label : undefined}
        className={cn(
          // Fixed padding (no re-centering) keeps the icon still while the sidebar width animates.
          'flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-xl px-4 text-sm font-bold whitespace-nowrap transition-colors',
          ICON_HOVER,
          isActive ? 'text-brand-ink' : 'text-ink-soft hover:bg-surface-muted',
          isActive && isCollapsed && 'bg-brand-soft',
        )}
      >
        {section.icon}
        <span className={cn('flex-1 text-left', fadeLabel(isCollapsed))}>{section.label}</span>
        <ChevronIcon
          className={cn(
            'size-4 shrink-0 transition-[rotate,opacity] duration-200 motion-reduce:transition-none',
            isOpen && 'rotate-180',
            isCollapsed && 'opacity-0',
          )}
        />
      </button>
      {/*
        grid-rows 0fr -> 1fr animates the height. `visibility` (inline, so it also applies without CSS)
        hides the closed list from assistive tech and the tab order; its transition flips it only
        after the collapse finishes. `inert` backs that up for keyboard users.
      */}
      <div
        className={cn(
          'grid transition-[grid-template-rows,visibility,opacity] duration-300 ease-out motion-reduce:transition-none',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
        style={{ visibility: isOpen ? 'visible' : 'hidden' }}
        inert={!isOpen}
      >
        <div className="min-h-0 overflow-hidden">
          <ul id={listId} className="mt-1 ml-5 flex flex-col gap-1 border-l-2 border-line pl-2">
            {section.items.map((item) => (
              <SidebarItem key={item.to} item={item} />
            ))}
          </ul>
        </div>
      </div>
    </li>
  )
}

/** Labels fade and slide out (instead of unmounting) while the sidebar collapses. */
function fadeLabel(isCollapsed: boolean) {
  return cn(
    'transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none',
    isCollapsed ? 'pointer-events-none -translate-x-2 opacity-0' : 'translate-x-0 opacity-100 delay-75',
  )
}

/** Icon micro-motion on hover for nav entries. */
const ICON_HOVER =
  '[&>svg:first-child]:transition-transform [&>svg:first-child]:duration-200 [&>svg:first-child]:ease-out motion-safe:hover:[&>svg:first-child]:scale-110'

function SidebarItem({ item }: { item: NavItem }) {
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        className={({ isActive }) =>
          cn(
            // `before:` is the active indicator: a bar that grows in on the left edge.
            'relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors duration-200',
            'before:absolute before:top-2 before:bottom-2 before:-left-[0.625rem] before:w-0.5 before:rounded-full before:bg-brand before:transition-[scale] before:duration-300 before:ease-out motion-reduce:before:transition-none',
            isActive ? 'before:scale-y-100' : 'before:scale-y-0',
            ICON_HOVER,
            isActive
              ? 'bg-brand-soft text-brand-ink'
              : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
          )
        }
      >
        {item.icon}
        {item.label}
      </NavLink>
    </li>
  )
}

function TabBar() {
  const { pathname } = useLocation()
  const section = sectionForPath(pathname)
  // App-level pages (e.g. /settings) have no section pages to tab between.
  if (!section) return null
  const { items } = section

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface-raised/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgb(64_46_28/0.12)] backdrop-blur-md lg:hidden"
    >
      <ul className="flex px-1">
        {items.map((item) => (
          <li key={item.to} className="min-w-0 flex-1">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                // min-h-14 keeps the touch target above 44px.
                cn(
                  'group flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-[0.6875rem] font-semibold',
                  isActive ? 'text-brand-ink' : 'text-ink-muted',
                )
              }
            >
              {/* The pill behind the active icon is pure decoration; it grows in when the tab activates. */}
              <span className="relative flex h-7 w-12 items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 scale-x-50 rounded-full bg-brand-soft opacity-0 transition-[scale,opacity] duration-300 ease-out group-aria-[current=page]:scale-x-100 group-aria-[current=page]:opacity-100 motion-reduce:transition-none"
                />
                <span className="relative flex transition-transform duration-200 ease-out group-active:scale-90 motion-reduce:transition-none">
                  {item.icon}
                </span>
              </span>
              {/* Labels must not wrap onto two lines. */}
              <span className="w-full truncate text-center">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function PanelIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </svg>
  )
}

function ChevronIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m5 7.5 5 5 5-5" />
    </svg>
  )
}
