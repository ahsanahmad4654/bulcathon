import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { FRAGMENT_ALPHA, FRAGMENT_BETA, TOTAL_MS } from '@/game/content'
import { formatClock, getEnding, type Ending } from '@/game/rules'
import { useGame, type LogEntry } from '@/game/store'
import { Fog } from '@/components/brand/Haunting'
import { LinkMark, Wordmark } from '@/components/brand/Mark'
import { Button } from '@/components/ui/button'
import { enterFullscreen } from '@/lib/fullscreen'
import { cn } from '@/lib/utils'

const TONE: Record<Ending['tone'], string> = {
  clear: 'text-clear',
  lilac: 'text-lilac',
  flare: 'text-flare',
  alarm: 'text-alarm',
}

function useRunStats() {
  const hints = useGame((s) => Object.values(s.hints).filter(Boolean).length)
  const wrong = useGame((s) => s.wrong[1] + s.wrong[2] + s.wrong[3])
  const clues = useGame((s) => Object.values(s.clues).filter(Boolean).length)
  return { hints, wrong, clues }
}

/** R restarts after an ending. */
function useRestartKey(restart: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'r' || e.key === 'R') restart()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [restart])
}

/* ───────────── Escaped ───────────── */

export function EscapeScreen() {
  const remaining = useGame((s) => s.endedRemaining ?? 0)
  const log = useGame((s) => s.log)
  const restart = useGame((s) => s.restart)
  const { hints, wrong, clues } = useRunStats()
  const ending = getEnding({ hints, wrong, remaining })
  const [phase, setPhase] = useState<'sever' | 'result'>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'result' : 'sever',
  )
  useRestartKey(restart)

  useEffect(() => {
    if (phase !== 'sever') return
    const id = window.setTimeout(() => setPhase('result'), 1700)
    return () => window.clearTimeout(id)
  }, [phase])

  const playAgain = () => {
    restart()
    enterFullscreen()
    useGame.getState().start()
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Escaped"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className="night-sky fixed inset-0 z-50 flex flex-col overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_30rem_at_20%_115%,rgb(79_227_176/0.12),transparent_70%)]" aria-hidden />
      <Fog strength={0.6} />
      <div className="relative z-10 flex h-11 shrink-0 items-center gap-4 border-b border-line bg-void px-4 sm:px-5">
        <Wordmark />
        <span className="h-4 w-px bg-line-strong" aria-hidden />
        <span className="min-w-0 truncate font-mono text-xs text-ash">deadlink://exit/closed</span>
        <span className="ml-auto shrink-0 whitespace-nowrap font-mono text-xs text-clear">0 more tabs</span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <AnimatePresence mode="wait">
          {phase === 'sever' ? (
            <motion.div
              key="sever"
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              className="grid min-h-full place-items-center p-6 text-center"
              role="status"
            >
              <div>
                <LinkMark severed className="mx-auto h-28 text-paper sm:h-36" dot="var(--color-clear)" />
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7, duration: 0.3 }}
                  className="mt-8 font-mono text-xl text-paper sm:text-2xl"
                >
                  link severed.
                </motion.p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mx-auto grid min-h-full max-w-[1400px] items-center gap-12 px-5 py-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-16 lg:px-14"
            >
              <div className="min-w-0">
                <p className="label flex items-center gap-2 text-clear">
                  <Check className="size-4" aria-hidden /> Link severed
                </p>
                <h1 className="display mt-3 text-[clamp(4.5rem,13vw,12rem)] leading-[0.85]">Escaped.</h1>
                <p className="mt-5 font-mono text-lg text-ash sm:text-[24px]">You got out with {formatClock(remaining)} left.</p>

                <div className="mt-8 text-clear">
                  <p className="font-mono text-[64px] font-light leading-none tabular-nums sm:text-[88px]">{formatClock(remaining)}</p>
                  <p className="label mt-2 flex items-center gap-1.5 text-[11px]">
                    <Check className="size-3.5" aria-hidden /> Timer stopped
                  </p>
                </div>

                <div className="mt-8 max-w-lg border-t border-line pt-4">
                  <p className="label text-[11px] text-ash">Your ending</p>
                  <p className={cn('display mt-2 text-[32px] sm:text-[40px]', TONE[ending.tone])}>{ending.title}</p>
                  <p className="mt-1 text-[16px] text-ash">{ending.line}</p>
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Button onClick={playAgain} autoFocus>
                    Play again <ArrowRight aria-hidden />
                  </Button>
                  <Button variant="outline" onClick={restart}>
                    Restart
                  </Button>
                </div>
                <p className="mt-3 text-sm text-faint">Play again starts a new clock now. Restart goes back to the start page. R restarts.</p>
              </div>

              <CaseFile log={log} remaining={remaining} hints={hints} wrong={wrong} clues={clues} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

/** "How you got out": a paper case file taped to the screen. */
function CaseFile({ log, remaining, hints, wrong, clues }: { log: LogEntry[]; remaining: number; hints: number; wrong: number; clues: number }) {
  const solves = log.filter((e) => e.kind === 'solve' || e.kind === 'escape')
  const at = (i: number) => (solves[i] ? formatClock(TOTAL_MS - solves[i].remaining) : '--:--')

  // Group the clues and hints you found under the level where you found them.
  const notes: string[][] = [[], [], []]
  let level = 0
  for (const e of log) {
    if (e.kind === 'solve' || e.kind === 'escape') level++
    else if ((e.kind === 'clue' || e.kind === 'hint') && level < 3) notes[level].push(e.text)
  }

  const steps = [
    { title: 'The History', text: `You put your history back in order. The first letters spell SHIFT. Fragment A: ${FRAGMENT_ALPHA.label}.` },
    { title: 'The Consent', text: `You switched off the four trackers and kept the essentials. The exit_token showed Fragment B: ${FRAGMENT_BETA.label}.` },
    { title: 'The Exit', text: `You shifted ${FRAGMENT_BETA.label} back 3 letters, as Fragment A said. It spells OFFLINE. You typed it into the address bar.` },
  ]

  return (
    <motion.section
      aria-label="How you got out"
      initial={{ opacity: 0, y: -20, rotate: 4 }}
      animate={{ opacity: 1, y: 0, rotate: 1.5 }}
      transition={{ type: 'spring', stiffness: 160, damping: 18, delay: 0.15 }}
      className="paper-slip relative w-full p-6 sm:p-8"
    >
      <span className="absolute -top-2.5 left-10 h-5 w-20 rotate-[-4deg] bg-paper/70 shadow-sm" aria-hidden />
      <span className="absolute -top-2.5 right-10 h-5 w-20 rotate-[5deg] bg-paper/70 shadow-sm" aria-hidden />
      <div className="flex items-end justify-between gap-4 border-b-2 border-void pb-3">
        <h2 className="display text-[28px] sm:text-[34px]">How you got out</h2>
        <p className="label shrink-0 pb-1 text-[10px] text-void">Deadlink case 404</p>
      </div>

      <ol>
        {steps.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[2.75rem_1fr_auto] gap-x-3 border-b border-void/20 py-4">
            <span className="display text-[30px] leading-none text-violet">0{i + 1}</span>
            <div>
              <p className="display text-[22px]">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-void/80">{s.text}</p>
              {notes[i].length > 0 && (
                <ul className="mt-1.5 space-y-0.5">
                  {notes[i].map((n) => (
                    <li key={n} className="font-mono text-[11px] text-void/60">
                      + {n}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <span className="pt-1 font-mono text-sm tabular-nums" title="Time on the clock when you cleared it">
              {at(i)}
            </span>
          </li>
        ))}
      </ol>

      <dl className="mt-4 grid grid-cols-3 gap-3 text-void">
        {[
          ['Clues', `${clues} / 4`],
          ['Hints', `${hints} / 3`],
          ['Wrong tries', String(wrong)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="label text-[10px] text-void/60">{k}</dt>
            <dd className="font-mono text-lg">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex items-end justify-between border-t-2 border-void pt-3">
        <p className="label text-[11px]">Time left</p>
        <p className="font-mono text-[28px] leading-none tabular-nums">{formatClock(remaining)}</p>
      </div>
    </motion.section>
  )
}

/* ───────────── Time up: shown inside the browser, the tab stays open ───────────── */

export function TimeoutPanel() {
  const restart = useGame((s) => s.restart)
  const unlocked = useGame((s) => s.unlocked)
  const fragments = useGame((s) => s.fragments)
  const { hints, clues } = useRunStats()
  useRestartKey(restart)

  const rows: [string, ReactNode][] = [
    ['Level', <span key="l" className="font-semibold text-paper">{unlocked} of 3</span>],
    ['Fragment A', <Found key="a" yes={fragments.alpha} />],
    ['Fragment B', <Found key="b" yes={fragments.beta} />],
    ['Clues found', <span key="c" className="text-paper">{clues} of 4</span>],
    ['Hints used', <span key="h" className="text-paper">{hints} of 3</span>],
    ['Puzzle actions', <span key="p" className="font-semibold text-paper">Switched off</span>],
  ]

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      aria-label="Time is up"
      className="relative min-h-full bg-[radial-gradient(48rem_28rem_at_25%_60%,rgb(255_92_122/0.16),transparent_70%)]"
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 py-12 sm:px-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16 lg:px-14 lg:py-16">
        <div className="min-w-0">
          <p className="label flex items-center gap-2 text-alarm">
            <X className="size-4" aria-hidden /> Time up
          </p>
          <h2 className="display mt-3 text-[clamp(4.25rem,11vw,10.5rem)] leading-[0.85]">Time’s up.</h2>
          <p className="mt-5 font-mono text-lg text-ash sm:text-[24px]">The loop wins this round. The tab stays open.</p>
          <Button onClick={restart} autoFocus className="mt-8">
            Restart <ArrowRight aria-hidden />
          </Button>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ash">
            Restart sets the timer back to 05:00, clears your fragments, hides clues and hints, and locks levels 2 and 3
            again. Answers sent after 00:00 never count. R restarts.
          </p>
        </div>

        <div>
          <p className="label border-b border-line-strong pb-3 text-paper">Where it stopped</p>
          <dl>
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-line py-3 text-[16px]">
                <dt className="text-ash">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </motion.section>
  )
}

function Found({ yes }: { yes: boolean }) {
  return yes ? (
    <span className="flex items-center gap-1.5 font-semibold text-clear">
      <Check className="size-4" aria-hidden /> Found
    </span>
  ) : (
    <span className="flex items-center gap-1.5 font-semibold text-alarm">
      <X className="size-4" aria-hidden /> Not found
    </span>
  )
}
