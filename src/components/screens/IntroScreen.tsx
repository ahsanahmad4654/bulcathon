import { motion } from 'motion/react'
import { Compass, DoorOpen, KeyRound, MousePointerClick, Keyboard, Maximize2, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect } from 'react'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { enterFullscreen, fullscreenSupported } from '@/lib/fullscreen'
import { Card, Overlay } from './Overlay'

const STEPS = [
  { icon: Compass, title: 'Explore the browser', text: 'Clues hide in familiar places: downloads, the padlock, cookie details, extensions.' },
  { icon: KeyRound, title: 'Earn two fragments', text: 'Each solved tab unlocks the next one and gives you a piece of the way out.' },
  { icon: DoorOpen, title: 'Break the loop', text: 'The last tab needs both fragments. Escape before the clock hits 00:00.' },
]

const KEYS: [string, string][] = [
  ['Tab / Shift+Tab', 'Move between controls'],
  ['Enter / Space', 'Press, open, toggle'],
  ['Ctrl+L or /', 'Jump to the address bar'],
  ['Alt+1 · 2 · 3', 'Switch tabs'],
  ['Space, then ↑ ↓', 'Pick up and move a list item'],
]

export function IntroScreen() {
  const startGame = useGame((s) => s.start)

  // Fullscreen must be requested inside the click/keypress itself, so it happens here, not in the store.
  const start = () => {
    enterFullscreen()
    startGame()
  }
  const muted = useGame((s) => s.muted)
  const toggleMute = useGame((s) => s.toggleMute)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'BODY') start()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <Overlay label="The Last Tab: how to play">
      <Card>
        <div className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-violet/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 -right-24 size-72 rounded-full bg-mint/15 blur-3xl" aria-hidden />

        <div className="relative p-6 sm:p-10">
          <div className="flex items-center gap-3">
            <LoopMark />
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-mute">Bulcathon 2026 · Escape the Internet</p>
          </div>

          <h1 className="mt-5 text-5xl font-bold tracking-tight sm:text-7xl">
            The <span className="text-gradient">Last Tab</span>
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-mute sm:text-lg">
            The last tab will not close. Every exit leads back to <span className="font-mono text-ink">loop://home</span>.{' '}
            <span className="text-ink">LOOP</span>, the algorithm that runs this browser, wants you to stay. Forever. You
            have <span className="font-semibold text-ink">five minutes</span> to break the loop.
          </p>

          <ol className="mt-8 grid gap-3 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
                className="rounded-2xl border border-line bg-panel/80 p-4"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-violet/15 text-violet">
                    <s.icon className="size-4" />
                  </span>
                  <span className="font-mono text-xs text-faint">0{i + 1}</span>
                </div>
                <p className="font-semibold">{s.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-mute">{s.text}</p>
              </motion.li>
            ))}
          </ol>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-panel/50 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <MousePointerClick className="size-4 text-mint" /> Touch &amp; mouse
              </p>
              <ul className="space-y-1 text-sm text-mute">
                <li>Tap or click anything that looks like part of a browser.</li>
                <li>Drag the grip ⋮⋮ to reorder, or use the ↑ ↓ buttons.</li>
                <li>Each level has one optional hint. Hints shape your ending.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-line bg-panel/50 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Keyboard className="size-4 text-mint" /> Keyboard
              </p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                {KEYS.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt>
                      <kbd className="rounded-md border border-line-strong bg-raised px-1.5 py-0.5 font-mono text-[11px] text-ink">{k}</kbd>
                    </dt>
                    <dd className="text-mute">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="ghost" onClick={toggleMute} aria-pressed={!muted}>
              {muted ? <VolumeX /> : <Volume2 />} Sound {muted ? 'off' : 'on'}
            </Button>
            <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
              <Button size="lg" onClick={start} autoFocus className="group">
                <Play className="transition-transform group-hover:scale-110" /> Start the clock
                <span className="rounded-md bg-void/15 px-2 py-0.5 font-mono">05:00</span>
              </Button>
              {fullscreenSupported() && (
                <p className="flex items-center justify-center gap-1.5 text-xs text-faint sm:justify-end">
                  <Maximize2 className="size-3" aria-hidden /> Opens in full screen · Esc to leave
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>
    </Overlay>
  )
}

export function LoopMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="lm" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="var(--color-mint)" />
          <stop offset="1" stopColor="var(--color-violet)" />
        </linearGradient>
      </defs>
      <rect x="2" y="6" width="36" height="28" rx="7" fill="none" stroke="url(#lm)" strokeWidth="2.5" />
      <path d="M2 14h36" stroke="url(#lm)" strokeWidth="2.5" />
      <path
        d="M13 24c0-2.2 1.6-3.6 3.4-3.6 3.6 0 3.6 7.2 7.2 7.2 1.8 0 3.4-1.4 3.4-3.6s-1.6-3.6-3.4-3.6c-3.6 0-3.6 7.2-7.2 7.2-1.8 0-3.4-1.4-3.4-3.6z"
        fill="none"
        stroke="url(#lm)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
