interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rotation: number
  spin: number
  color: string
  shape: 'rect' | 'circle'
}

const DURATION_MS = 1600
const PARTICLE_COUNT = 140
const GRAVITY = 0.32
const DRAG = 0.985

const FALLBACK_COLORS = ['#3f7454', '#e5735a', '#c38a12', '#3f7fae', '#8cbf9c']

/** Reads the palette from the design tokens so the burst matches the active theme. */
function paletteColors(): string[] {
  const style = getComputedStyle(document.documentElement)
  const colors = ['--color-brand', '--color-accent', '--series-4', '--series-3', '--color-brand-line']
    .map((name) => style.getPropertyValue(name).trim())
    .filter(Boolean)
  return colors.length > 0 ? colors : FALLBACK_COLORS
}

function createParticles(width: number, height: number, colors: string[]): Particle[] {
  const originX = width / 2
  const originY = height * 0.62
  return Array.from({ length: PARTICLE_COUNT }, (_, index) => {
    // Fan upwards: angles between roughly 200° and 340°.
    const angle = Math.PI * (1.1 + Math.random() * 0.8)
    const speed = 9 + Math.random() * 11
    return {
      x: originX + (Math.random() - 0.5) * 40,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 5 + Math.random() * 6,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.4,
      color: colors[index % colors.length]!,
      shape: Math.random() > 0.7 ? 'circle' : 'rect',
    }
  })
}

/**
 * Fires a short confetti burst on a temporary full-screen canvas.
 * Degrades to a no-op when canvas 2D is unavailable (e.g. jsdom).
 * Returns a function that stops the animation and removes the canvas early.
 */
export function burstConfetti(): () => void {
  const canvas = document.createElement('canvas')
  let context: CanvasRenderingContext2D | null = null
  try {
    context = canvas.getContext('2d')
  } catch {
    context = null
  }
  if (!context) return () => {}

  const ctx = context
  const ratio = window.devicePixelRatio || 1
  const width = window.innerWidth
  const height = window.innerHeight
  canvas.width = width * ratio
  canvas.height = height * ratio
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '60',
  })
  document.body.appendChild(canvas)
  ctx.scale(ratio, ratio)

  const particles = createParticles(width, height, paletteColors())
  const startedAt = performance.now()
  let frame = 0

  const stop = () => {
    cancelAnimationFrame(frame)
    canvas.remove()
  }

  const draw = (now: number) => {
    const elapsed = now - startedAt
    if (elapsed >= DURATION_MS) return stop()
    // Fade out over the last third of the animation.
    const fade = Math.min(1, (DURATION_MS - elapsed) / (DURATION_MS / 3))
    ctx.clearRect(0, 0, width, height)
    ctx.globalAlpha = fade
    for (const p of particles) {
      p.vx *= DRAG
      p.vy = p.vy * DRAG + GRAVITY
      p.x += p.vx
      p.y += p.vy
      p.rotation += p.spin
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rotation)
      ctx.fillStyle = p.color
      if (p.shape === 'circle') {
        ctx.beginPath()
        ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
      }
      ctx.restore()
    }
    frame = requestAnimationFrame(draw)
  }

  frame = requestAnimationFrame(draw)
  return stop
}
