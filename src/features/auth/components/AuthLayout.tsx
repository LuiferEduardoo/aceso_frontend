import { Fragment, useId, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react'
import { Outlet, useLocation } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { BrandMark } from '@/shared/ui/BrandMark'
import { AuthSceneTransition, type AuthScene } from './AuthSceneTransition'
import type { AuthOutletContext } from './authScene'

/** Copy per scene. The headline is the scene's one heading; the other scene's copy is aria-hidden. */
const SCENE_COPY: Record<AuthScene, { headline: string; subtitle: string }> = {
  login: { headline: 'Cuida tu cuerpo, celebra cada paso.', subtitle: 'Entrenamiento, salud y hábitos en un solo lugar.' },
  register: { headline: 'Empieza hoy tu camino.', subtitle: 'Crea tu cuenta y da el primer paso hacia tus hábitos.' },
  forgot: { headline: 'Respira, a todos nos pasa.', subtitle: 'Te enviaremos un enlace para volver a entrar.' },
  reset: { headline: 'Un nuevo comienzo, con calma.', subtitle: 'Elige una contraseña nueva y vuelve a tu rutina.' },
}
const SCENES: AuthScene[] = ['login', 'register', 'forgot', 'reset']

function sceneFor(pathname: string): AuthScene {
  if (pathname.startsWith('/register')) return 'register'
  if (pathname.startsWith('/forgot-password')) return 'forgot'
  if (pathname.startsWith('/reset-password')) return 'reset'
  return 'login'
}

function visibleRect(element: HTMLElement | null): DOMRect | null {
  const rect = element?.getBoundingClientRect()
  return rect && rect.width > 0 ? rect : null
}

/**
 * Shared route element for /login, /register, /forgot-password and /reset-password: two panels
 * from `lg:` (brand illustration + form), a single column below. Everything stays mounted across
 * these routes so the scene can change as one choreographed move: on register the panels trade
 * sides (real grid order, animated with FLIP by `AuthSceneTransition`), the copy re-words itself
 * and the illustration turns into a sunrise; the password recovery scenes keep the sides and
 * fall into a calm night (moon and stars).
 */
export function AuthLayout() {
  const { pathname } = useLocation()
  const scene = sceneFor(pathname)
  const swapped = scene === 'register'
  const [celebrating, setCelebrating] = useState(false)
  const stageRef = useRef<HTMLElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const columnRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const brandLogoRef = useRef<HTMLSpanElement>(null)
  const mobileLogoRef = useRef<HTMLSpanElement>(null)
  const targets = useMemo(() => ({ stage: stageRef, brand: brandRef, column: columnRef, content: contentRef }), [])
  const context = useMemo<AuthOutletContext>(
    () => ({ setCelebrating, logoRect: () => visibleRect(brandLogoRef.current) ?? visibleRect(mobileLogoRef.current) }),
    [],
  )

  return (
    <main
      ref={stageRef}
      data-auth-layout=""
      data-scene={scene}
      data-side={swapped ? 'brand-right' : 'brand-left'}
      // `clip` (not `hidden`) keeps the glide from ever creating a second scroll container.
      className={cn(
        'relative grid min-h-dvh overflow-x-clip bg-surface text-ink',
        swapped ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]' : 'lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]',
      )}
    >
      <AuthSceneTransition scene={scene} targets={targets} />
      <BrandPanel ref={brandRef} logoRef={brandLogoRef} scene={scene} celebrating={celebrating} className={swapped ? 'lg:order-2' : undefined} />

      <div ref={columnRef} className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2.5">
              <BrandMark ref={mobileLogoRef} className="size-10 rounded-2xl" />
              <span className="text-xl font-extrabold tracking-tight text-brand-ink">Aceso</span>
            </div>
            {/* Decorative on mobile: the card's own heading names the page. */}
            <div aria-hidden="true" className="mt-3 grid text-sm font-semibold text-ink-muted">
              {SCENES.map((id) => (
                <p key={id} className="auth-copy" data-active={id === scene}>
                  <Words text={SCENE_COPY[id].headline} />
                </p>
              ))}
            </div>
          </div>

          <div ref={contentRef} className="auth-swap">
            <Outlet context={context} />
          </div>
        </div>
      </div>
    </main>
  )
}

/** Splits a line into words so each one can rise in on its own beat (`--i` drives the stagger). */
function Words({ text, offset = 0 }: { text: string; offset?: number }) {
  // The space sits outside the inline-block word, where it is not collapsed away.
  return text.split(' ').map((word, index) => (
    <Fragment key={index}>
      <span className="auth-word" style={{ '--i': index + offset } as CSSProperties}>
        {word}
      </span>{' '}
    </Fragment>
  ))
}

interface BrandPanelProps {
  scene: AuthScene
  celebrating: boolean
  className?: string
  ref: Ref<HTMLDivElement>
  logoRef: Ref<HTMLSpanElement>
}

/**
 * Brand panel. The logo and art are decorative; the active scene's headline is a real heading
 * so the panel still says something to assistive tech. Both scenes' copy share one grid cell, so
 * the block keeps the height of the taller one and never jumps while the words swap.
 */
function BrandPanel({ scene, celebrating, className, ref, logoRef }: BrandPanelProps) {
  return (
    <div
      ref={ref}
      data-auth-brand=""
      data-scene={scene}
      data-celebrate={celebrating ? '' : undefined}
      className={cn(
        'relative z-10 hidden overflow-hidden bg-[linear-gradient(160deg,#e3eedf_0%,#cfe1cf_45%,#f6dccd_100%)] text-[#20372a] lg:flex lg:flex-col lg:p-12 dark:bg-[linear-gradient(160deg,#1f2b22_0%,#1a2620_50%,#2e1f1a_100%)] dark:text-[#e4efe6]',
        className,
      )}
    >
      {/* Dawn wash for the register scene; fades over the day gradient. */}
      <div
        aria-hidden="true"
        className="auth-dawn pointer-events-none absolute inset-0 bg-[linear-gradient(175deg,#f7e3d3_0%,#f9d2b8_50%,#f3b79b_100%)] dark:bg-[linear-gradient(175deg,#2a2420_0%,#3a2621_55%,#4a2a20_100%)]"
      />

      {/* Night wash for the password recovery scenes. */}
      <div
        aria-hidden="true"
        className="auth-night pointer-events-none absolute inset-0 bg-[linear-gradient(170deg,#d9e0ef_0%,#c3cde4_50%,#dccfe2_100%)] dark:bg-[linear-gradient(170deg,#121827_0%,#18203a_55%,#261f33_100%)]"
      />

      <div aria-hidden="true" className="relative z-10 flex items-center gap-3">
        <BrandMark ref={logoRef} className="size-11 rounded-2xl" />
        <span className="text-2xl font-extrabold tracking-tight">Aceso</span>
      </div>

      <div className="relative z-10 mt-12 grid max-w-md xl:mt-16">
        {SCENES.map((id) => {
          const active = id === scene
          const words = SCENE_COPY[id].headline.split(' ').length
          return (
            <div key={id} className="auth-copy" data-active={active} aria-hidden={active ? undefined : true}>
              <h2 className="text-4xl leading-tight font-extrabold tracking-tight">
                <Words text={SCENE_COPY[id].headline} />
              </h2>
              <p className="mt-3 text-lg opacity-80">
                <span className="auth-word" style={{ '--i': words + 1 } as CSSProperties}>
                  {SCENE_COPY[id].subtitle}
                </span>
              </p>
            </div>
          )
        })}
      </div>

      <WellnessIllustration />
    </div>
  )
}

const POLLEN = [
  { left: '22%', top: '58%', delay: '0s', duration: '11s' },
  { left: '48%', top: '66%', delay: '3.5s', duration: '9s' },
  { left: '64%', top: '48%', delay: '6s', duration: '12s' },
  { left: '36%', top: '40%', delay: '8s', duration: '10s' },
  { left: '78%', top: '62%', delay: '1.8s', duration: '10.5s' },
]

const STARS = [
  { left: '12%', top: '8%', size: '3px', delay: '0s' },
  { left: '30%', top: '18%', size: '2px', delay: '1.2s' },
  { left: '46%', top: '4%', size: '3px', delay: '2.6s' },
  { left: '58%', top: '26%', size: '2px', delay: '0.7s' },
  { left: '20%', top: '34%', size: '2px', delay: '3.1s' },
  { left: '40%', top: '30%', size: '3px', delay: '1.9s' },
  { left: '88%', top: '44%', size: '2px', delay: '2.2s' },
]

const BIRDS = [
  { x: 0, y: 14, scale: 1, delay: '0s' },
  { x: 34, y: 0, scale: 0.8, delay: '-0.4s' },
  { x: 62, y: 20, scale: 0.65, delay: '-0.9s' },
]

/**
 * Soft sun over rolling hills with a sprouting leaf, split into layers so each can be sized
 * on its own: the sun keeps its aspect ratio (its viewBox has room for the pulsing halo), the
 * hills stretch to the full width, and the sprout sits on the hills. The register scene morphs
 * it into a sunrise (index.css): the sun sinks to the horizon and warms, the hills shift palette,
 * the sprout grows and gets a sibling, and the pollen gives way to birds. The recovery scenes
 * (forgot/reset) turn it into a calm night: the sun cools into a crescent moon, the hills take a
 * blue palette and the pollen gives way to twinkling stars.
 */
function WellnessIllustration() {
  const crescentId = `auth-crescent-${useId().replace(/[^\w-]/g, '')}`
  return (
    <div aria-hidden="true" className="relative -mx-12 -mb-12 mt-8 min-h-72 flex-1">
      <svg viewBox="0 0 300 300" className="absolute top-0 right-[10%] aspect-square w-[clamp(9rem,30%,15rem)] overflow-visible">
        <defs>
          {/* Crescent: the full disc minus an offset one. */}
          <mask id={crescentId}>
            <circle cx="150" cy="150" r="62" fill="white" />
            <circle cx="178" cy="132" r="54" fill="black" />
          </mask>
        </defs>
        <g className="auth-sun-pos">
          <g className="auth-sun">
            <g className="auth-sun-day">
              <circle cx="150" cy="150" r="100" className="auth-halo fill-[#f4a88f] dark:fill-[#b8604a]" opacity="0.18" />
              <circle cx="150" cy="150" r="62" className="fill-[#f4a88f] dark:fill-[#b8604a]" opacity="0.85" />
              <circle cx="150" cy="150" r="62" className="auth-sun-dawn fill-[#f6a06a] dark:fill-[#d9774a]" />
              <circle cx="150" cy="150" r="62" className="auth-sun-glow fill-[#ffd7a8] dark:fill-[#e08a5f]" />
            </g>
            {/* Recovery scenes: the sun cools into a crescent moon. */}
            <g className="auth-moon">
              <circle cx="150" cy="150" r="96" className="auth-halo fill-[#fdf6dc] dark:fill-[#f3e9c6]" opacity="0.22" />
              <circle cx="150" cy="150" r="62" mask={`url(#${crescentId})`} className="fill-[#fbf3d5] dark:fill-[#efe3bb]" />
            </g>
          </g>
        </g>
      </svg>

      <svg viewBox="0 0 120 40" className="auth-birds absolute top-[6%] left-[14%] w-[clamp(4.5rem,14%,7rem)] overflow-visible">
        {BIRDS.map((bird) => (
          <g key={bird.x} transform={`translate(${bird.x} ${bird.y}) scale(${bird.scale})`}>
            <path
              className="auth-bird stroke-[#3f5e4a] dark:stroke-[#cfe3d4]"
              style={{ animationDelay: bird.delay }}
              d="M0 8 Q6 0 12 7 Q18 0 24 8"
              fill="none"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </svg>

      <svg viewBox="0 0 600 260" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[62%] w-full overflow-visible">
        <g className="auth-hill-pos auth-hill-back">
          <path className="auth-hill" d="M-60 150 C60 90 220 95 320 130 S520 170 660 100 V260 H-60Z" />
        </g>
        <g className="auth-hill-pos auth-hill-mid">
          <path className="auth-hill" d="M-60 200 C80 150 260 160 360 190 S520 220 660 175 V260 H-60Z" />
        </g>
        <g className="auth-hill-pos auth-hill-front">
          <path className="auth-hill" d="M-60 240 C120 205 300 220 420 235 S560 245 660 228 V260 H-60Z" />
        </g>
      </svg>

      <svg viewBox="-16 -16 130 112" className="absolute bottom-[16%] left-[16%] w-[clamp(5rem,13%,7.5rem)] overflow-visible">
        <g className="auth-sprout-grow">
          <g className="auth-sprout stroke-[#3f7454] dark:stroke-[#8cbf9c]" strokeWidth="5" strokeLinecap="round" fill="none">
            <path d="M30 90 C30 60 32 40 40 20" />
            <path className="auth-leaf auth-leaf-right fill-[#8cbf9c] dark:fill-[#5a8f68]" d="M40 20 C60 0 92 4 96 10 C92 34 64 44 40 30Z" />
            <path className="auth-leaf auth-leaf-left fill-[#b5d4b8] dark:fill-[#3f7454]" d="M33 55 C18 38 -6 40 -10 46 C-4 64 18 68 33 60Z" />
            <g className="auth-bloom" stroke="none">
              <circle cx="40" cy="8" r="5" className="fill-[#f4a88f] dark:fill-[#f08a70]" />
              <circle cx="47" cy="13" r="5" className="fill-[#f4a88f] dark:fill-[#f08a70]" />
              <circle cx="44" cy="21" r="5" className="fill-[#f4a88f] dark:fill-[#f08a70]" />
              <circle cx="36" cy="21" r="5" className="fill-[#f4a88f] dark:fill-[#f08a70]" />
              <circle cx="33" cy="13" r="5" className="fill-[#f4a88f] dark:fill-[#f08a70]" />
              <circle cx="40" cy="15" r="4" className="fill-[#fbe3a0] dark:fill-[#f1cd85]" />
            </g>
          </g>
        </g>
      </svg>

      {/* Second, smaller sprout with a bud: appears for the register scene. */}
      <svg viewBox="-10 -10 70 80" className="absolute bottom-[15%] left-[27%] w-[clamp(2.75rem,7%,4rem)] overflow-visible">
        <g className="auth-sprout-new stroke-[#3f7454] dark:stroke-[#8cbf9c]" strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M20 66 C20 46 21 32 26 18" />
          <path className="fill-[#9cc8a6] dark:fill-[#5a8f68]" d="M24 30 C36 14 56 18 58 22 C54 38 38 42 24 36Z" />
          <path className="fill-[#b5d4b8] dark:fill-[#3f7454]" d="M20 48 C10 36 -6 38 -8 42 C-4 54 10 56 20 52Z" />
          <circle cx="26" cy="12" r="6" stroke="none" className="fill-[#f6a06a] dark:fill-[#f08a70]" />
        </g>
      </svg>

      <div className="auth-stars-layer absolute inset-0">
        {STARS.map((star) => (
          <span
            key={star.left}
            className="auth-star absolute rounded-full bg-[#fffbea] shadow-[0_0_6px_#fff6cf] dark:bg-[#fff4d6]"
            style={{ left: star.left, top: star.top, width: star.size, height: star.size, animationDelay: star.delay }}
          />
        ))}
      </div>

      <div className="auth-pollen-layer absolute inset-0">
        {POLLEN.map((p) => (
          <span
            key={p.left}
            className="auth-pollen absolute size-1.5 rounded-full bg-[#fff4d6] dark:bg-[#f1cd85]"
            style={{ left: p.left, top: p.top, animationDelay: p.delay, animationDuration: p.duration }}
          />
        ))}
      </div>
    </div>
  )
}
