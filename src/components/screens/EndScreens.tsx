import confetti from 'canvas-confetti'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, KeyRound, Lightbulb, Loader2, RotateCcw, Search, Sparkles, TriangleAlert, WifiOff, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatClock, getEnding } from '@/game/rules'
import { useGame, type LogKind } from '@/game/store'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Card, Overlay } from './Overlay'

const KIND_ICON: Record<LogKind, typeof Search> = {
  clue: Search,
  hint: Lightbulb,
  wrong: XCircle,
  solve: KeyRound,
  escape: WifiOff,
}
const KIND_TINT: Record<LogKind, string> = {
  clue: 'bg-violet/15 text-violet',
  hint: 'bg-amber/15 text-amber',
  wrong: 'bg-rose/15 text-rose',
  solve: 'bg-mint/15 text-mint',
  escape: 'bg-mint text-void',
}
const TONE = {
  mint: 'text-mint',
  violet: 'text-violet',
  amber: 'text-amber',
  rose: 'text-rose',
}

function useRunStats() {
  const hints = useGame((s) => Object.values(s.hints).filter(Boolean).length)
  const wrong = useGame((s) => s.wrong[1] + s.wrong[2] + s.wrong[3])
  const clues = useGame((s) => Object.values(s.clues).filter(Boolean).length)
  const fragments = useGame((s) => Number(s.fragments.alpha) + Number(s.fragments.beta))
  return { hints, wrong, clues, fragments }
}

/* ───────────── Escape ───────────── */

export function EscapeScreen() {
  const remaining = useGame((s) => s.endedRemaining ?? 0)
  const log = useGame((s) => s.log)
  const restart = useGame((s) => s.restart)
  const { hints, wrong, clues } = useRunStats()
  const ending = getEnding({ hints, wrong, remaining })
  const [phase, setPhase] = useState<'disconnect' | 'result'>('disconnect')

  useEffect(() => {
    const id = window.setTimeout(() => {
      setPhase('result')
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const colors = ['#5eead4', '#a78bfa', '#e8ebf7']
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.35 }, colors })
        window.setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0 }, colors }), 250)
        window.setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1 }, colors }), 400)
      }
    }, 1900)
    return () => window.clearTimeout(id)
  }, [])

  // Story beats only: wrong answers are summarised in the stats, not the timeline.
  const beats = log.filter((e) => e.kind !== 'wrong')

  return (
    <AnimatePresence mode="wait">
      {phase === 'disconnect' ? (
        <motion.div
          key="dc"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
          className="fixed inset-0 z-50 grid place-items-center bg-void"
          role="status"
        >
          <div className="text-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.2 }}
            >
              <WifiOff className="mx-auto size-16 text-mint" strokeWidth={1.5} />
            </motion.div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-6 font-mono text-sm text-mute">
              Disconnecting from LOOP…
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1 }}
              className="mt-2 text-3xl font-semibold tracking-tight"
            >
              You are offline.
            </motion.p>
          </div>
        </motion.div>
      ) : (
        <Overlay key="res" label="You escaped" className="bg-void/85">
          <Card>
            <div className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-mint/15 blur-3xl" aria-hidden />
            <div className="relative p-6 sm:p-10">
              <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-mint">
                <Sparkles className="size-3.5" /> Loop broken · you escaped
              </p>
              <h1 className={cn('mt-3 text-4xl font-bold tracking-tight sm:text-6xl', TONE[ending.tone])}>{ending.title}</h1>
              <p className="mt-3 max-w-xl text-lg text-mute">{ending.line}</p>

              <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Time left" value={formatClock(remaining)} big />
                <Stat label="Hints used" value={`${hints} / 3`} />
                <Stat label="Wrong answers" value={String(wrong)} />
                <Stat label="Clues found" value={String(clues)} />
              </dl>

              <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wider text-faint">How you escaped</h2>
              <ol className="relative space-y-2 border-l border-line pl-5">
                {beats.map((e, i) => {
                  const Icon = KIND_ICON[e.kind]
                  return (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + i * 0.07 }}
                      className="relative flex items-start gap-3"
                    >
                      <span className={cn('absolute -left-[33px] grid size-6 place-items-center rounded-full ring-4 ring-chrome', KIND_TINT[e.kind])}>
                        <Icon className="size-3" aria-hidden />
                      </span>
                      <span className="w-12 shrink-0 pt-0.5 font-mono text-xs text-faint">{formatClock(e.remaining)}</span>
                      <span className="text-sm leading-relaxed text-ink">{e.text}</span>
                    </motion.li>
                  )
                })}
              </ol>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-faint">LOOP: “You will be back. Everyone comes back.”</p>
                <Button size="lg" onClick={restart} autoFocus>
                  <RotateCcw /> Play again
                </Button>
              </div>
            </div>
          </Card>
        </Overlay>
      )}
    </AnimatePresence>
  )
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className={cn('rounded-2xl border p-4', big ? 'border-mint/40 bg-mint/[0.07]' : 'border-line bg-panel/70')}>
      <dt className="text-xs text-faint">{label}</dt>
      <dd className={cn('mt-1 font-mono font-bold tabular-nums', big ? 'text-3xl text-mint' : 'text-2xl')}>{value}</dd>
    </div>
  )
}

/* ───────────── Timeout ───────────── */

export function TimeoutScreen() {
  const restart = useGame((s) => s.restart)
  const unlocked = useGame((s) => s.unlocked)
  const { hints, wrong, clues, fragments } = useRunStats()

  return (
    <Overlay label="Time is up" className="bg-[#0b0509]/85">
      <Card className="border-rose/30">
        <div className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-rose/15 blur-3xl" aria-hidden />
        <div className="relative p-6 text-center sm:p-10">
          <Loader2 className="mx-auto size-10 animate-spin text-rose/80" aria-hidden />
          <p className="mt-4 font-mono text-xs uppercase tracking-[0.25em] text-rose">Time is up · connection kept alive</p>
          <motion.p
            initial={{ letterSpacing: '0.5em', opacity: 0 }}
            animate={{ letterSpacing: '0.05em', opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="mt-2 font-mono text-7xl font-bold text-ink sm:text-8xl"
          >
            00:00
          </motion.p>
          <p className="mx-auto mt-4 max-w-md text-lg text-mute">
            LOOP: <span className="text-ink">“See? You never wanted to leave.”</span>
          </p>
          <p className="mx-auto mt-2 flex max-w-md items-center justify-center gap-1.5 text-sm text-faint">
            <TriangleAlert className="size-4" aria-hidden /> Every puzzle is now disabled. Late answers do not count.
          </p>

          <dl className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-3 text-left sm:grid-cols-4">
            <Stat label="Reached" value={`L${unlocked} / 3`} />
            <Stat label="Fragments" value={`${fragments} / 2`} />
            <Stat label="Clues found" value={String(clues)} />
            <Stat label="Hints · wrong" value={`${hints} · ${wrong}`} />
          </dl>

          <Button size="lg" onClick={restart} autoFocus className="mt-8">
            <RotateCcw /> Restart
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-faint">
            <Eye className="size-3.5" aria-hidden /> The timer, fragments, clues and hints reset, and levels 2 and 3 lock again.
          </p>
        </div>
      </Card>
    </Overlay>
  )
}
