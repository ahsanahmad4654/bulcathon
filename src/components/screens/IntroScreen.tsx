import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useRemaining } from '@/game/hooks'
import { formatClock } from '@/game/rules'
import { useGame } from '@/game/store'
import { Bats, Cobweb } from '@/components/brand/Atmosphere'
import { flickStatic, useTitleGlitch } from '@/game/fx'
import { LinkMark } from '@/components/brand/Mark'
import { enterFullscreen, fullscreenSupported } from '@/lib/fullscreen'
import { cn } from '@/lib/utils'

/** One film for wide screens, one for tall ones. */
const FILM = {
  wide: { src: '/media/intro-wide.mp4', poster: '/media/poster-wide.jpg' },
  portrait: { src: '/media/intro-portrait.mp4', poster: '/media/poster-portrait.jpg' },
}
const HERO = '/media/hero.jpg'

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const isPortrait = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth

/**
 * Before the clock: the intro film plays once, full window, the moment the page opens.
 * Then the landing settles in: a detective's desk under a lamp, seen through fog.
 * The 05:00 clock starts only on Start.
 */
export function IntroScreen() {
  const introSeen = useGame((s) => s.introSeen)
  const setIntroSeen = useGame((s) => s.setIntroSeen)
  // Reduced motion shows a still: the film is skipped.
  const [phase, setPhase] = useState<'film' | 'start'>(() => (introSeen || prefersReducedMotion() ? 'start' : 'film'))

  const finishFilm = () => {
    setIntroSeen(true)
    setPhase('start')
    flickStatic()
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={phase === 'film' ? 'Intro film' : 'DEADLINK: start'}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45 } }}
      className="fixed inset-0 z-50 overflow-clip bg-void"
    >
      <AnimatePresence initial={false}>
        {phase === 'film' ? <IntroFilm key="film" onDone={finishFilm} /> : <Landing key="start" onReplay={() => setPhase('film')} />}
      </AnimatePresence>
    </motion.div>
  )
}

/* ───────────── The intro film ───────────── */

function Brand({ className }: { className?: string }) {
  return (
    <span className={cn('label flex items-center gap-3 text-[11px] text-paper sm:text-xs', className)}>
      <LinkMark className="h-[17px]" />
      <span className="hidden sm:inline">Bulcathon 2026 / Escape the Internet</span>
    </span>
  )
}

function IntroFilm({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [film, setFilm] = useState<'wide' | 'portrait'>(() => (isPortrait() ? 'portrait' : 'wide'))
  const [time, setTime] = useState({ now: 0, total: 5 })
  const done = useRef(false)

  const finish = () => {
    if (done.current) return
    done.current = true
    onDone()
  }
  const finishRef = useRef(finish)
  useEffect(() => {
    finishRef.current = finish
  })

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    // Muted, so the browser lets it autoplay. If it still refuses, go straight to the landing.
    video.play()?.catch(() => finishRef.current())
    // Never get stuck on a film that will not load.
    const stall = window.setTimeout(() => {
      if (video.paused || !video.duration) finishRef.current()
    }, 2600)
    const cap = window.setTimeout(() => finishRef.current(), 9000)

    let raf = 0
    const loop = () => {
      const v = videoRef.current
      if (barRef.current && v?.duration) barRef.current.style.transform = `scaleX(${v.currentTime / v.duration})`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        finishRef.current()
      }
    }
    // Turn the phone in the first moment and the film follows.
    const onTurn = () => {
      const v = videoRef.current
      if (!v || v.currentTime > 0.2 || v.ended) return
      setFilm(isPortrait() ? 'portrait' : 'wide')
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onTurn)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(stall)
      window.clearTimeout(cap)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onTurn)
    }
  }, [])

  const fmt = (s: number) => `0:${String(Math.min(59, Math.floor(s))).padStart(2, '0')}`

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9 } }}
      className="absolute inset-0 overflow-hidden bg-black"
    >
      <video
        key={film}
        ref={videoRef}
        src={FILM[film].src}
        poster={FILM[film].poster}
        muted
        playsInline
        autoPlay
        preload="auto"
        onEnded={finish}
        onError={finish}
        onLoadedMetadata={(e) => {
          const total = e.currentTarget.duration || 5
          setTime((t) => ({ ...t, total }))
        }}
        onTimeUpdate={(e) => {
          const now = e.currentTarget.currentTime
          setTime((t) => ({ ...t, now }))
        }}
        className="absolute inset-0 size-full object-cover"
        aria-label="DEADLINK opening film: Every exit leads back here."
      />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-void/70 to-transparent px-4 py-[18px] sm:px-10 sm:py-[30px]">
        <Brand />
        <span className="flex items-center gap-4 text-[13px] text-ash">
          <span className="hidden sm:inline">Esc or Space skips</span>
          <button
            onClick={finish}
            autoFocus
            className="label h-11 border border-paper/55 bg-void/60 px-5 text-[12px] text-paper transition-colors hover:border-signal hover:bg-signal hover:text-void focus-visible:border-signal focus-visible:bg-signal focus-visible:text-void"
          >
            Skip intro
          </button>
        </span>
      </div>

      <div className="absolute inset-x-4 bottom-[22px] flex items-center gap-5 sm:inset-x-10 sm:bottom-[34px]">
        <div className="relative h-[3px] flex-1 bg-paper/20" aria-hidden>
          <div ref={barRef} className="absolute inset-0 origin-left bg-signal" style={{ transform: 'scaleX(0)' }} />
        </div>
        <p className="font-mono text-sm tabular-nums text-paper" aria-hidden>
          {fmt(time.now)} / {fmt(time.total)}
        </p>
      </div>
    </motion.div>
  )
}

/* ───────────── The landing ───────────── */

const HOW_TO: [string, string][] = [
  ['The goal', 'Five minutes. Three levels. Find two fragments and use them both to cut the link.'],
  ['Mouse or touch', 'Click or tap objects to look closer. Drag bookmarks, or use the arrow buttons.'],
  ['Keyboard', 'Tab moves. Enter selects and checks. H opens a hint, Esc closes it. R restarts at the end.'],
]
const TAGLINE = 'Every exit leads back here'

/** A layer of the 3D scene, pushed back (negative z) or pulled forward, and scaled to fill the frame again. */
function Layer({ z, scale, children, className }: { z: number; scale: number; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('absolute inset-0 [transform-style:preserve-3d]', className)} style={{ transform: `translateZ(${z}px) scale(${scale})` }}>
      {children}
    </div>
  )
}

function Landing({ onReplay }: { onReplay: () => void }) {
  const status = useGame((s) => s.status)
  const startGame = useGame((s) => s.start)
  const muted = useGame((s) => s.muted)
  const toggleMute = useGame((s) => s.toggleMute)
  const theme = useGame((s) => s.theme)
  const toggleTheme = useGame((s) => s.toggleTheme)
  const remaining = useRemaining()
  const launching = status === 'playing'
  const glitching = useTitleGlitch(launching ? 1 : 0)
  const [lean, setLean] = useState(false)
  const sceneRef = useRef<HTMLDivElement>(null)
  const torchRef = useRef<HTMLDivElement>(null)

  // Fullscreen must be requested inside the click or key press itself, so it happens here.
  const start = () => {
    if (useGame.getState().status !== 'intro') return
    enterFullscreen()
    startGame()
    flickStatic()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'BODY') start()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // The room leans toward the pointer, and a faint torch follows it.
  useEffect(() => {
    if (prefersReducedMotion()) return
    let tx = 0
    let ty = 0
    let cx = 0
    let cy = 0
    let raf = 0
    let running = false
    const tick = () => {
      cx += (tx - cx) * 0.07
      cy += (ty - cy) * 0.07
      const settled = Math.abs(tx - cx) < 0.0015 && Math.abs(ty - cy) < 0.0015
      if (settled) {
        cx = tx
        cy = ty
      }
      if (sceneRef.current) {
        sceneRef.current.style.transform = `rotateY(${(cx * 4.6).toFixed(3)}deg) rotateX(${(-cy * 3.4).toFixed(3)}deg) translate3d(${(cx * -20).toFixed(2)}px, ${(cy * -14).toFixed(2)}px, 0)`
      }
      if (settled) {
        running = false
        return
      }
      raf = requestAnimationFrame(tick)
    }
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2
      ty = (e.clientY / window.innerHeight - 0.5) * 2
      torchRef.current?.style.setProperty('--mx', `${e.clientX}px`)
      torchRef.current?.style.setProperty('--my', `${e.clientY}px`)
      if (!running) {
        running = true
        raf = requestAnimationFrame(tick)
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.1 }}
      className="absolute inset-0 overflow-clip [perspective-origin:50%_48%] [perspective:1300px]"
    >
      <div
        ref={sceneRef}
        className="absolute inset-0 transition-transform duration-[450ms] ease-[cubic-bezier(.2,.7,.2,1)] [transform-style:preserve-3d] will-change-transform"
      >
        <Layer z={-240} scale={1.33} className="bg-black">
          <img src={HERO} alt="A detective's desk under a lamp, covered in photographs and red string" className="fx-push fx-hero size-full object-cover opacity-95" />
          <div className="fx-lamp absolute inset-0" aria-hidden />
          <div className="fx-tint absolute inset-0" aria-hidden />
        </Layer>
        <Layer z={-140} scale={1.18}>
          <i className="fx-blob fx-b1" aria-hidden />
          <i className="fx-blob fx-b2" aria-hidden />
          <i className="fx-blob fx-b3" aria-hidden />
        </Layer>
        <Layer z={-40} scale={1.031}>
          <div className="fx-creep pointer-events-none" aria-hidden />
        </Layer>
        <div className="pointer-events-none absolute -inset-[10%]" style={{ transform: 'translateZ(-20px)' }} aria-hidden>
          <div className={cn('fx-vig absolute inset-0', lean && theme === 'haunt' && 'close')} />
        </div>
        <div ref={torchRef} className="fx-torch pointer-events-none absolute inset-0" style={{ transform: 'translateZ(-15px) scale(1.012)' }} aria-hidden />
        <Layer z={-18} scale={1.014} className="pointer-events-none">
          <Bats />
          <Cobweb corner="tl" size={230} />
          <Cobweb corner="tr" size={180} />
        </Layer>

        <Layer z={55} scale={0.9577}>
          <div className="absolute inset-0 flex flex-col justify-between overflow-y-auto overflow-x-hidden px-[clamp(22px,4.4vw,78px)] pb-[clamp(22px,4vh,52px)] pt-[clamp(20px,3.6vh,42px)]">
            <div className="flex flex-none items-center justify-between gap-4">
              <Brand />
              <div className="flex items-center gap-2 sm:gap-3">
                <button onClick={toggleMute} aria-pressed={!muted} className="label h-11 px-2 text-[11px] text-ash hover:text-paper">
                  Sound {muted ? 'off' : 'on'}
                </button>
                <ThemePill theme={theme} onToggle={toggleTheme} />
                <button
                  onClick={onReplay}
                  disabled={launching}
                  className="label hidden h-11 items-center gap-2.5 border border-paper/45 px-4 text-[11px] text-paper transition-colors hover:border-paper hover:bg-paper/[0.08] sm:inline-flex"
                >
                  ▸ Replay intro
                </button>
              </div>
            </div>

            <div className="relative min-h-16 flex-1">
              <Whisper style={{ left: 0, top: '15%', '--dur': '17s', '--delay': '2s' } as CSSProperties} className="text-[clamp(12px,1.1vw,16px)]">
                you were here before.
              </Whisper>
              <Whisper style={{ left: 0, top: '32%', '--dur': '21s', '--delay': '8s' } as CSSProperties} className="text-[clamp(11px,1vw,15px)]">
                nobody else is online.
              </Whisper>
              <Whisper style={{ right: 0, top: '55%', '--dur': '25s', '--delay': '14s' } as CSSProperties} className="hidden text-[clamp(11px,1vw,15px)] md:block">
                the tab remembers every exit.
              </Whisper>
            </div>

            <div className="flex min-w-0 flex-col gap-[clamp(8px,1.4vh,16px)]">
              <Title glitching={glitching} />
              <Typed text={TAGLINE} />

              <div className="mt-[clamp(6px,1.4vh,16px)] hidden flex-wrap gap-[clamp(14px,2.2vw,32px)] min-[861px]:[@media(min-height:661px)]:flex">
                {HOW_TO.map(([title, text]) => (
                  <div key={title} className="w-[clamp(210px,21vw,306px)] border-t border-paper/30 pt-3">
                    <p className="label mb-1.5 text-[11px] text-ash">{title}</p>
                    <p className="text-[clamp(13px,1.05vw,16px)] leading-normal text-paper">{text}</p>
                  </div>
                ))}
              </div>

              <div className="mt-[clamp(12px,2.4vh,28px)] flex flex-col items-stretch gap-5 md:flex-row md:flex-wrap md:items-end md:justify-between">
                <div className="order-2 flex flex-col gap-4 md:order-1 md:flex-row md:items-center md:gap-6">
                  <button
                    onClick={start}
                    disabled={launching}
                    autoFocus
                    onPointerEnter={() => setLean(true)}
                    onPointerLeave={() => setLean(false)}
                    onFocus={() => setLean(true)}
                    onBlur={() => setLean(false)}
                    className={cn(
                      'glow-go label inline-flex h-[clamp(54px,7.4vh,68px)] items-center justify-center gap-3.5 bg-signal px-[clamp(22px,2.6vw,38px)] text-sm text-void transition-all duration-200',
                      launching && 'cursor-default opacity-55',
                    )}
                  >
                    {launching ? 'Opening 01 / The History…' : 'Start the clock'} {!launching && <span aria-hidden>→</span>}
                  </button>
                  <div className="max-w-[300px] text-[13px] leading-snug text-ash">
                    <p>{launching ? 'The tab is loading the history. It kept a recording of you.' : 'The 05:00 timer starts only when you press Start.'}</p>
                    {!launching && fullscreenSupported() && <p className="mt-1 text-faint">Opens in full screen. Esc leaves it.</p>}
                  </div>
                  <button
                    onClick={onReplay}
                    disabled={launching}
                    className="label inline-flex h-12 items-center justify-center gap-2.5 border border-paper/45 px-4 text-[11px] text-paper sm:hidden"
                  >
                    ▸ Replay intro
                  </button>
                </div>

                <div className="order-1 md:order-2 md:ml-auto md:text-right">
                  <p
                    className={cn(
                      'font-mono text-[clamp(38px,min(6.4vw,13vh),100px)] font-light leading-[0.84] tracking-tight tabular-nums',
                      launching && 'text-signal',
                    )}
                  >
                    {launching ? formatClock(remaining) : '05:00'}
                  </p>
                  <p className="label mt-2.5 text-[11px] text-ash">Time left / {launching ? 'running' : 'not started'}</p>
                </div>
              </div>
            </div>
          </div>
        </Layer>
      </div>
    </motion.div>
  )
}

function Whisper({ children, className, style }: { children: string; className?: string; style: CSSProperties }) {
  return (
    <span
      aria-hidden
      style={style}
      className={cn('fx-whisper pointer-events-none absolute z-[4] whitespace-nowrap font-mono tracking-[0.07em] text-lilac', className)}
    >
      {children}
    </span>
  )
}

/** The poster title: extruded paper letters, a violet echo, and an RGB split when it glitches. */
export function Title({
  glitching,
  as: As = 'h1',
  size = 'text-[clamp(42px,min(13.2vw,23vh),216px)]',
}: {
  glitching: boolean
  as?: 'h1' | 'p'
  size?: string
}) {
  const word = 'Deadlink'
  const ly = cn('display absolute left-0 top-0 block whitespace-nowrap leading-[0.84] tracking-[0.02em]', size)
  return (
    <div className={cn('fx-swell relative leading-[0.84]', glitching && 'glitching')}>
      <span aria-hidden className={cn(ly, 'fx-rg fx-rg-r z-[2] text-alarm')}>
        {word}
      </span>
      <span aria-hidden className={cn(ly, 'fx-rg fx-rg-c z-[2] text-clear')}>
        {word}
      </span>
      <span aria-hidden className={cn(ly, 'fx-echo z-[1]')}>
        {word}
      </span>
      <As className={cn('display fx-main extrude relative z-[3] block whitespace-nowrap leading-[0.84] tracking-[0.02em] text-paper', size)}>{word}</As>
    </div>
  )
}

/** The tagline types itself out, with a lime block cursor. */
function Typed({ text }: { text: string }) {
  const [n, setN] = useState(() => (prefersReducedMotion() ? text.length : 0))
  useEffect(() => {
    if (n >= text.length) return
    const id = window.setTimeout(() => setN((c) => c + 1), n === 0 ? 500 : 52)
    return () => window.clearTimeout(id)
  }, [n, text])
  return (
    <p className="min-h-[1.3em] font-mono text-[clamp(14px,1.75vw,27px)] tracking-[0.01em] text-paper">
      <span className="sr-only">{text}</span>
      <span aria-hidden>{text.slice(0, n)}</span>
      <span aria-hidden className="animate-blink ml-0.5 inline-block w-[0.58em] bg-signal align-[-0.07em]">
        &nbsp;
      </span>
    </p>
  )
}

/** Haunted or Midnight. */
export function ThemePill({ theme, onToggle, className }: { theme: 'haunt' | 'snow'; onToggle: () => void; className?: string }) {
  return (
    <button
      onClick={onToggle}
      aria-pressed={theme === 'snow'}
      aria-label={theme === 'snow' ? 'Theme: Midnight. Switch to Haunted' : 'Theme: Haunted. Switch to Midnight'}
      className={cn(
        'label inline-flex h-[30px] shrink-0 items-center gap-2 rounded-full border border-chrl px-3 text-[10px] tracking-[0.14em] text-ash transition-colors hover:border-paper hover:text-paper',
        className,
      )}
    >
      <i className="block size-[9px] rounded-full bg-signal" aria-hidden />
      {theme === 'snow' ? 'Midnight' : 'Haunted'}
    </button>
  )
}
