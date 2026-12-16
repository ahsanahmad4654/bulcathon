import { motion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { FRAGMENT_A, FRAGMENT_B, KILL_CODE, TOTAL_CLUES, TOTAL_MS } from '@/game/content'
import { formatClock, getEnding, type Ending } from '@/game/rules'
import { useGame, type LogEntry } from '@/game/store'
import { Cobweb } from '@/components/brand/Atmosphere'
import { StaticChrome } from '@/components/browser/TabStrip'
import { Button, KeyCap } from '@/components/ui/button'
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
  useRestartKey(restart)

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
      className="haunt-screen fixed inset-0 z-50 flex flex-col overflow-clip bg-void"
    >
      <Cobweb corner="tl" size={150} className="z-[3] !text-paper/[0.13] max-sm:hidden" />
      <Cobweb corner="tr" size={120} className="z-[3] !text-paper/[0.13] max-sm:hidden" />
      <StaticChrome title="Escaped" url="deadlink://exit/closed" />

      <div className="relative z-[2] min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        {/* The link was already severed by the shutdown. Here is how you got out. */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42 }}
          className="flex min-h-full flex-wrap items-center gap-[clamp(20px,3.6vw,60px)] px-4 py-[clamp(18px,4vh,54px)] sm:px-[clamp(18px,4vw,72px)]"
        >
          <div className="flex min-w-[280px] flex-1 flex-col gap-[clamp(10px,1.6vh,18px)]">
            <p className="label text-[10px] font-normal text-clear">✓ Link severed</p>
            <h1 className="display text-[clamp(52px,11vw,170px)] leading-[0.86] tracking-[0.02em]">Escaped.</h1>
            <p className="font-mono text-[clamp(14px,1.6vw,24px)] text-paper">You got out with {formatClock(remaining)} left.</p>
            <p className="font-mono text-[clamp(44px,7vw,100px)] font-light leading-[0.85] tracking-[-0.02em] text-clear tabular-nums">
              {formatClock(remaining)}
            </p>
            <p className="label text-[10px] font-normal text-ash">Timer stopped</p>

            <div className="mt-2 max-w-lg border-t border-paper/[0.18] pt-3">
              <p className="label text-[10px] font-normal text-ash">Your ending</p>
              <p className={cn('display mt-1.5 text-[clamp(26px,3vw,40px)]', TONE[ending.tone])}>{ending.title}</p>
              <p className="mt-1 text-[14px] text-ash">{ending.line}</p>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-3">
              <Button onClick={playAgain} autoFocus>
                Play again <span aria-hidden>→</span>
              </Button>
              <Button variant="outline" onClick={restart}>
                Restart <KeyCap className="font-normal">R</KeyCap>
              </Button>
            </div>
            <p className="text-[13px] text-faint">Play again starts a new clock now. Restart goes back to the start page.</p>
          </div>

          <CaseFile log={log} remaining={remaining} hints={hints} wrong={wrong} clues={clues} />
        </motion.div>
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
    { title: 'The History', text: `You counted the visits to each exit. Fragment A: ${FRAGMENT_A.label}.` },
    { title: 'The Bookmarks', text: `You sorted the errors by saved time. Their first letters spell Fragment B: ${FRAGMENT_B.label}.` },
    { title: 'The Task Manager', text: `The 4th, 2nd and 3rd letters of ${FRAGMENT_B.label} spell the kill code: ${KILL_CODE}.` },
  ]

  return (
    <motion.section
      aria-label="How you got out"
      initial={{ opacity: 0, y: -20, rotate: 4 }}
      animate={{ opacity: 1, y: 0, rotate: 1 }}
      transition={{ type: 'spring', stiffness: 160, damping: 18, delay: 0.15 }}
      className="paper-slip w-full p-[clamp(18px,2.4vw,28px)] shadow-[0_20px_50px_rgba(0,0,0,0.66)] sm:w-[clamp(280px,34vw,420px)] max-sm:!rotate-0"
    >
      <h2 className="display mb-1 flex items-baseline justify-between gap-2.5 border-b-2 border-ink pb-2.5 text-2xl tracking-[0.02em]">
        How you got out <span className="font-mono text-[9px] font-normal tracking-[0.16em] text-[#6b5f4f]">Deadlink case 404</span>
      </h2>

      <ol>
        {steps.map((st, i) => (
          <li key={st.title} className="flex gap-3 border-b border-ink/20 py-3">
            <span className="display w-[30px] flex-none text-lg text-deep">0{i + 1}</span>
            <div className="flex-1">
              <p className="display text-base tracking-[0.02em]">{st.title}</p>
              <p className="mt-1 text-[13px] leading-[1.45]">{st.text}</p>
              {notes[i].length > 0 && (
                <ul className="mt-1.5 space-y-0.5">
                  {notes[i].map((n) => (
                    <li key={n} className="font-mono text-[11px] text-ink/60">
                      + {n}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <span className="font-mono text-[13px] tabular-nums" title="Time on the clock when you cleared it">
              {at(i)}
            </span>
          </li>
        ))}
      </ol>

      <dl className="mt-3 grid grid-cols-3 gap-3">
        {[
          ['Clues', `${clues} / ${TOTAL_CLUES}`],
          ['Hints', `${hints} / 3`],
          ['Wrong tries', String(wrong)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#6b5f4f]">{k}</dt>
            <dd className="font-mono text-base">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex justify-between pt-3 font-mono text-xs uppercase tracking-[0.14em]">
        <span>Time left</span>
        <span className="tabular-nums">{formatClock(remaining)}</span>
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
    ['Level', <b key="l" className="font-semibold">{unlocked} of 3</b>],
    ['Fragment A', <Found key="a" yes={fragments.a} />],
    ['Fragment B', <Found key="b" yes={fragments.b} />],
    ['Clues found', <b key="c" className="font-semibold">{clues} of {TOTAL_CLUES}</b>],
    ['Hints used', <b key="h" className="font-semibold">{hints} of 3</b>],
    ['Puzzle actions', <b key="p" className="font-semibold">Switched off</b>],
  ]

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42 }}
      aria-label="Time is up"
      className="relative flex min-h-full flex-wrap items-center gap-[clamp(20px,3.6vw,60px)] bg-[radial-gradient(48rem_28rem_at_25%_60%,rgb(255_92_122/0.12),transparent_70%)] px-4 py-[clamp(18px,4vh,54px)] sm:px-[clamp(18px,4vw,72px)]"
    >
      <div className="flex min-w-[280px] flex-1 flex-col gap-[clamp(10px,1.6vh,18px)]">
        <p className="label text-[10px] font-normal text-alarm">✕ Time up</p>
        <h2 className="display text-[clamp(52px,11vw,170px)] leading-[0.86] tracking-[0.02em]">Time’s up.</h2>
        <p className="font-mono text-[clamp(14px,1.6vw,24px)] text-paper">The loop wins this round. The tab stays open.</p>
        <p className="font-mono text-[clamp(44px,7vw,100px)] font-light leading-[0.85] tracking-[-0.02em] text-alarm tabular-nums">00:00</p>
        <div className="mt-3.5">
          <Button onClick={restart} autoFocus>
            Restart <span aria-hidden>→</span>
          </Button>
        </div>
        <p className="max-w-[420px] text-[14px] leading-[1.55] text-ash">
          Restart sets the timer back to 05:00, clears your fragments and locks levels 2 and 3 again. Answers sent after 00:00
          never count. R restarts.
        </p>
      </div>

      <div className="w-full sm:w-[clamp(260px,30vw,400px)]">
        <p className="label text-[10px] font-normal text-paper">Where it stopped</p>
        <dl className="mt-3">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3.5 border-b border-paper/[0.18] py-[11px] text-[14px]">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </motion.section>
  )
}

function Found({ yes }: { yes: boolean }) {
  return yes ? <b className="font-semibold text-clear">✓ Found</b> : <b className="font-semibold text-alarm">✕ Not found</b>
}
