import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Maximize2, Play } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useGame } from '@/game/store'
import { Fog, Lamp, Whisper } from '@/components/brand/Haunting'
import { LinkMark } from '@/components/brand/Mark'
import { Button } from '@/components/ui/button'
import { enterFullscreen, fullscreenSupported } from '@/lib/fullscreen'
import { cn } from '@/lib/utils'

const VIDEO = '/media/deadlink-intro.mp4'
const STILL = '/media/deadlink-still.jpg'

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Before the clock: the intro film plays once, full window, the moment the page opens.
 * Then the Start page settles in over the same picture. The 05:00 clock starts only on Start.
 */
export function IntroScreen() {
  const introSeen = useGame((s) => s.introSeen)
  const setIntroSeen = useGame((s) => s.setIntroSeen)
  // Reduced motion shows a still: the film is skipped and the Start page uses the still frame.
  const [phase, setPhase] = useState<'film' | 'start'>(() => (introSeen || prefersReducedMotion() ? 'start' : 'film'))

  const finishFilm = () => {
    setIntroSeen(true)
    setPhase('start')
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={phase === 'film' ? 'Intro film' : 'DEADLINK: start'}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      className="fixed inset-0 z-50 bg-void"
    >
      <AnimatePresence initial={false}>
        {phase === 'film' ? <IntroFilm key="film" onDone={finishFilm} /> : <StartPage key="start" onReplay={() => setPhase('film')} />}
      </AnimatePresence>
    </motion.div>
  )
}

/* ───────────── The intro film ───────────── */

function IntroFilm({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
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
    // Muted, so the browser lets it autoplay. If it still refuses, go straight to the Start page.
    video.play()?.catch(() => finishRef.current())

    let raf = 0
    const loop = () => {
      if (barRef.current && video.duration) barRef.current.style.transform = `scaleX(${video.currentTime / video.duration})`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        finishRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const fmt = (s: number) => `0:${String(Math.min(59, Math.floor(s))).padStart(2, '0')}`

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
      className="absolute inset-0 overflow-hidden bg-void"
    >
      <video
        ref={videoRef}
        src={VIDEO}
        poster="/media/deadlink-poster.jpg"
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
        className="absolute inset-0 size-full object-contain object-[15%_50%] [@media(min-aspect-ratio:4/3)]:object-cover"
        aria-label="Intro: You opened a dead link. Every exit leads back here."
      />
      <div className="scanlines vignette pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-void/80 to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-void/80 to-transparent" aria-hidden />

      <TopBar compactTitle>
        <span className="hidden text-sm text-paper/80 sm:inline">Esc or Space skips</span>
        <Button variant="outline" size="sm" onClick={finish} autoFocus className="h-12">
          Skip intro
        </Button>
      </TopBar>

      <div className="absolute inset-x-0 bottom-0 flex items-center gap-5 px-5 pb-6 sm:px-14 sm:pb-12">
        <div className="relative h-[3px] flex-1 bg-paper/25" aria-hidden>
          <div ref={barRef} className="absolute inset-0 origin-left bg-signal" style={{ transform: 'scaleX(0)' }} />
        </div>
        <p className="font-mono text-sm tabular-nums text-paper sm:text-base" aria-hidden>
          {fmt(time.now)} / {fmt(time.total)}
        </p>
      </div>
    </motion.div>
  )
}

function TopBar({ children, compactTitle = false }: { children: ReactNode; compactTitle?: boolean }) {
  return (
    <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-14 sm:pt-9">
      <p className="label flex items-center gap-3 text-[11px] text-paper sm:text-xs">
        <LinkMark className="h-5" />
        <span>
          Bulcathon 2026<span className={cn(compactTitle && 'hidden md:inline')}> / Escape the Internet</span>
        </span>
      </p>
      <div className="flex items-center gap-5">{children}</div>
    </div>
  )
}

/* ───────────── The Start page ───────────── */

const HOW_TO: [string, string][] = [
  ['The goal', 'Five minutes. Three levels. Find two fragments and use them both to cut the link.'],
  ['Mouse or touch', 'Click or tap browser parts to look closer. Drag history rows, or use the arrow buttons.'],
  ['Keyboard', 'Tab moves. Enter checks. H opens a hint, Esc closes it. Ctrl L jumps to the address bar.'],
]

function StartPage({ onReplay }: { onReplay: () => void }) {
  const startGame = useGame((s) => s.start)
  const muted = useGame((s) => s.muted)
  const toggleMute = useGame((s) => s.toggleMute)

  // Fullscreen must be requested inside the click/keypress itself, so it happens here, not in the store.
  const start = () => {
    enterFullscreen()
    startGame()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'BODY') start()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="absolute inset-0 overflow-y-auto overflow-x-hidden"
    >
      {/* The same picture the film opened on, sinking into violet night. */}
      <div className="pointer-events-none fixed inset-0" aria-hidden>
        <motion.img
          src={STILL}
          alt=""
          initial={{ scale: 1.06 }}
          animate={{ scale: 1 }}
          transition={{ duration: 6, ease: 'easeOut' }}
          className="absolute inset-0 size-full object-cover object-[70%_30%] opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-void via-void/70 to-void/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#140a2a] via-transparent to-void/60" />
        <div className="absolute inset-0 bg-[radial-gradient(60rem_30rem_at_30%_110%,rgb(123_77_255/0.35),transparent_70%)]" />
        <Lamp />
        <Fog strength={0.9} />
        <div className="scanlines vignette absolute inset-0" />
      </div>

      <TopBar compactTitle>
        <button onClick={toggleMute} aria-pressed={!muted} className="label px-1 py-3 text-[11px] text-ash hover:text-paper sm:text-xs">
          <span className="hidden sm:inline">Intro done / </span>Sound {muted ? 'off' : 'on'}
        </button>
        <Button variant="outline" size="sm" onClick={onReplay} className="hidden h-12 sm:inline-flex">
          <Play className="fill-current" aria-hidden /> Replay intro
        </Button>
      </TopBar>

      <Whisper className="left-5 top-[15%] sm:left-14 sm:top-[21%]" delay={0.5}>
        you were here before.
      </Whisper>
      <Whisper className="right-5 top-[22%] sm:left-14 sm:right-auto sm:top-[26%]" delay={3.5}>
        nobody else is online.
      </Whisper>
      <Whisper className="right-14 top-[58%] hidden lg:block" delay={6}>
        the tab remembers every exit.
      </Whisper>

      <div className="relative flex min-h-full flex-col justify-end px-5 pb-8 pt-32 sm:px-14 sm:pb-12">
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="display poster-shadow -ml-1 text-[clamp(4.5rem,21vw,8rem)] leading-[0.86] sm:text-[clamp(7rem,16vw,16rem)]"
        >
          Deadlink
        </motion.h1>
        <p className="mt-3 font-mono text-[19px] text-paper sm:mt-4 sm:text-[26px]">
          Every exit leads back here<span className="animate-blink">_</span>
        </p>

        <p className="mt-5 max-w-md text-[17px] leading-[1.6] text-ash sm:hidden">
          Five minutes, three levels. Tap browser parts to look closer. Find two fragments and use them both to cut the link.
        </p>

        <div className="mt-8 hidden max-w-5xl grid-cols-3 gap-8 sm:grid">
          {HOW_TO.map(([title, text]) => (
            <div key={title} className="border-t border-paper/30 pt-4">
              <p className="label text-ash">{title}</p>
              <p className="mt-2 text-[16px] leading-[1.55] text-paper/90">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-6 sm:mt-12 sm:flex-row sm:items-end sm:justify-between">
          <div className="order-2 flex flex-col gap-3 sm:order-1 sm:flex-row sm:items-center sm:gap-6">
            <Button onClick={start} autoFocus className="h-16 w-full px-10 sm:w-auto">
              Start the clock <ArrowRight aria-hidden />
            </Button>
            <div className="text-sm text-ash">
              <p>The 05:00 timer starts only when you press Start.</p>
              {fullscreenSupported() && (
                <p className="mt-1 flex items-center gap-1.5 text-faint">
                  <Maximize2 className="size-3" aria-hidden /> Opens in full screen. Esc leaves it.
                </p>
              )}
            </div>
            <Button variant="outline" onClick={onReplay} className="w-full sm:hidden">
              <Play className="fill-current" aria-hidden /> Replay intro
            </Button>
          </div>

          <div className="order-1 flex items-end justify-between border-t border-paper/30 pt-4 sm:order-2 sm:block sm:border-0 sm:pt-0 sm:text-right">
            <p className="order-2 font-mono text-[56px] font-light leading-none tabular-nums sm:text-[clamp(4.5rem,8vw,7rem)]">05:00</p>
            <p className="label order-1 text-[11px] text-ash sm:mt-2">
              <span className="sm:hidden">Not started</span>
              <span className="hidden sm:inline">Time left / not started</span>
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
