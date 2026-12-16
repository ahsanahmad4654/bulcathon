import { useEffect, useRef } from 'react'
import { useGame } from '@/game/store'
import { cn } from '@/lib/utils'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The film over everything: drifting dust (snow in Midnight), scanlines, grain,
 * and a burst of static on every glitch. All pointer-transparent, all decorative.
 */
export function Atmosphere() {
  const glitch = useGame((s) => s.glitch)
  const staticRef = useRef<HTMLDivElement>(null)

  // One static burst per glitch (and per flickStatic()), under 200 ms.
  useEffect(() => {
    let id: number | undefined
    const burst = () => {
      const el = staticRef.current
      if (!el || reducedMotion() || useGame.getState().theme === 'snow') return
      el.classList.remove('hit')
      void el.offsetWidth
      el.classList.add('hit')
      window.clearTimeout(id)
      id = window.setTimeout(() => el.classList.remove('hit'), 200)
    }
    if (glitch > 0) burst()
    window.addEventListener('deadlink:static', burst)
    return () => {
      window.removeEventListener('deadlink:static', burst)
    }
  }, [glitch])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60]">
      <Motes />
      <div className="fx-scan absolute inset-0" />
      <div className="fx-grain absolute inset-0" />
      <div ref={staticRef} className="fx-static absolute inset-0" />
    </div>
  )
}

/** Dust rising through lamplight. In Midnight it becomes falling snow. */
function Motes() {
  const ref = useRef<HTMLCanvasElement>(null)
  const theme = useGame((s) => s.theme)
  const themeRef = useRef(theme)
  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => {
    const cv = ref.current
    if (!cv || reducedMotion()) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    let w = 0
    let h = 0
    const size = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      cv.width = w * d
      cv.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
    }
    size()
    window.addEventListener('resize', size)
    const motes = Array.from({ length: 110 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.7 + 0.4,
      s: Math.random() * 0.22 + 0.05,
      d: Math.random() * 6.3,
      o: Math.random() * 0.5 + 0.15,
      fr: Math.random() * 2.4 + 0.8,
      fs: Math.random() * 0.9 + 0.35,
      sw: Math.random() * 1.5 + 0.5,
    }))
    let raf = 0
    const frame = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      const snow = themeRef.current === 'snow'
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]
        if (snow) {
          m.y += m.fs
          m.x += Math.sin(t / 1700 + m.d) * m.sw * 0.4
          if (m.y > h + 8) {
            m.y = -8
            m.x = Math.random() * w
          }
          ctx.beginPath()
          ctx.arc(m.x, m.y, m.fr, 0, 6.3)
          ctx.fillStyle = `rgba(234,243,255,${0.45 + 0.25 * Math.sin(t / 1100 + m.d)})`
          ctx.fill()
        } else {
          if (i > 57) continue
          m.y -= m.s
          m.x += Math.sin(t / 2600 + m.d) * 0.32
          if (m.y < -8) {
            m.y = h + 8
            m.x = Math.random() * w
          }
          ctx.beginPath()
          ctx.arc(m.x, m.y, m.r, 0, 6.3)
          ctx.fillStyle = `rgba(214,201,255,${m.o * (0.55 + 0.45 * Math.sin(t / 900 + m.d))})`
          ctx.fill()
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
    }
  }, [])

  return <canvas ref={ref} className="absolute inset-0 size-full opacity-80" />
}

/** A cobweb in a corner, with a spider that drops now and then. */
export function Cobweb({ corner, size, className }: { corner: 'tl' | 'tr' | 'bl'; size: number; className?: string }) {
  const place = {
    tl: '-left-1.5 -top-1.5',
    tr: '-right-1.5 -top-1.5 -scale-x-100',
    bl: '-left-2.5 -bottom-2.5 -scale-y-100',
  }[corner]
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      className={cn('fx-web pointer-events-none absolute', place, className)}
    >
      <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
        <path d="M2 2 L2 196 M2 2 L196 2 M2 2 L44 190 M2 2 L104 160 M2 2 L160 104 M2 2 L190 44" />
        <path d="M2 40 Q22 24 40 2 M2 74 Q42 44 74 2 M2 112 Q64 66 112 2 M2 152 Q86 90 152 2 M2 192 Q108 112 192 2" opacity=".85" />
      </g>
      <g className="drop" stroke="currentColor" strokeWidth="1" fill="currentColor">
        <path d="M126 30 L126 54" fill="none" />
        <ellipse cx="126" cy="60" rx="4.6" ry="5.6" />
        <path d="M121 56 l-5 -5 M131 56 l5 -5 M121 64 l-6 5 M131 64 l6 5" fill="none" />
      </g>
    </svg>
  )
}

/** Three bats cross the landing now and then. */
export function Bats() {
  return (
    <div aria-hidden className="fx-bats pointer-events-none absolute inset-0 overflow-hidden">
      {[1, 2, 3].map((n) => (
        <div key={n} className={`fx-bat-${n} absolute -left-[14vw] text-[#0a0612] opacity-0 will-change-transform`}>
          <svg width="120" height="46" viewBox="0 0 120 46" className="fx-bat block drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
            <g className="wing" fill="currentColor">
              <path d="M60 14c2.4 0 4.3 1.8 4.6 4.1 3.9-6.2 11.6-9.4 19.6-8.4-3.9 2.7-6 6.6-5.9 10.9 4.9-3.2 11-3.4 15.4-.6-6.8 1.1-11.2 4.9-13.4 10.2-5.8-4.3-13.1-4.1-18.4.6-.6.5-1.2 1.1-1.9 1.1s-1.3-.6-1.9-1.1c-5.3-4.7-12.6-4.9-18.4-.6-2.2-5.3-6.6-9.1-13.4-10.2 4.4-2.8 10.5-2.6 15.4.6.1-4.3-2-8.2-5.9-10.9 8-1 15.7 2.2 19.6 8.4.3-2.3 2.2-4.1 4.6-4.1z" />
            </g>
            <ellipse cx="60" cy="22" rx="3.4" ry="6.4" fill="currentColor" />
            <path d="M57 15l-1.6-5 3 2.6M63 15l1.6-5-3 2.6" fill="currentColor" />
          </svg>
        </div>
      ))}
    </div>
  )
}
