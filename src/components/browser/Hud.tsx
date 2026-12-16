import { AnimatePresence, motion } from 'motion/react'
import { FRAGMENT_A, FRAGMENT_B, LEVELS, type LevelId } from '@/game/content'
import { useRemaining } from '@/game/hooks'
import { formatClock } from '@/game/rules'
import { useGame } from '@/game/store'
import { cn } from '@/lib/utils'

/** The level header: number and name, both fragments, the one clock, and the three-step track under it. */
export function Hud() {
  const activeTab = useGame((s) => s.activeTab)

  return (
    <header className="relative z-[2] flex-none">
      <div className="flex flex-wrap items-center gap-x-[clamp(14px,2.4vw,34px)] gap-y-2.5 px-[clamp(16px,3vw,44px)] pt-[clamp(12px,2vh,20px)] [@media(max-height:800px)]:pt-[9px]">
        <div className="flex min-w-0 items-center gap-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="display text-[30px] leading-[0.8] text-signal sm:text-[clamp(34px,4.4vw,56px)]"
              aria-hidden
            >
              0{activeTab}
            </motion.span>
          </AnimatePresence>
          <div className="min-w-0">
            <p className="label mb-1 text-[10px] font-normal text-ash">Level {activeTab} of 3</p>
            <h1 className="display truncate text-[clamp(20px,2.6vw,36px)] tracking-[0.02em]">The {LEVELS[activeTab].title}</h1>
          </div>
        </div>

        <div className="order-last flex w-full gap-2.5 sm:order-none sm:w-auto">
          <FragmentSlot which="a" />
          <FragmentSlot which="b" />
        </div>

        <Clock className="ml-auto" />
      </div>

      <Tracker />
      <TimeAnnouncer />
    </header>
  )
}

/* ───────────── Fragments: found ones stay pinned at the top ───────────── */

function FragmentSlot({ which }: { which: 'a' | 'b' }) {
  const has = useGame((s) => s.fragments[which])
  const data = which === 'a' ? FRAGMENT_A : FRAGMENT_B
  const letter = which === 'a' ? 'A' : 'B'
  const from = which === 'a' ? 'History' : 'Bookmarks'

  return (
    <motion.div
      key={has ? 'has' : 'none'}
      initial={has ? { opacity: 0, y: -10, scale: 0.96 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      aria-label={`Fragment ${letter}: ${has ? data.label : `not found yet (from ${from})`}`}
      className={cn(
        'min-w-0 flex-1 border px-[13px] py-[7px] sm:w-auto sm:min-w-[120px] sm:flex-none',
        has ? (which === 'a' ? 'border-signal bg-signal/[0.06]' : 'border-lilac bg-lilac/[0.06]') : 'border-paper/30',
      )}
    >
      <p className="label mb-[3px] text-[9px] font-normal tracking-[0.18em] text-ash" aria-hidden>
        {which === 'a' ? '◇' : '◯'} Fragment {letter}
      </p>
      <p
        aria-hidden
        className={cn(
          'truncate font-mono',
          has ? (which === 'a' ? 'text-[17px] tracking-[0.22em] text-signal' : 'text-[15px] tracking-[0.1em] text-lilac') : 'text-[17px] tracking-[0.22em] text-paper/45',
        )}
      >
        {has ? data.label : '? ? ?'}
      </p>
    </motion.div>
  )
}

/* ───────────── The clock: one timer, always on ───────────── */

type ClockState = 'normal' | 'low' | 'critical' | 'up' | 'stopped' | 'idle'

function clockState(remaining: number, status: string): ClockState {
  if (status === 'intro') return 'idle'
  if (status === 'escaped') return 'stopped'
  if (status === 'timeout' || remaining <= 0) return 'up'
  if (remaining <= 30_000) return 'critical'
  if (remaining <= 60_000) return 'low'
  return 'normal'
}

const CLOCK_STYLE: Record<ClockState, { color: string; label: string }> = {
  idle: { color: 'text-paper', label: 'Time left / not started' },
  normal: { color: 'text-paper', label: 'Time left' },
  low: { color: 'text-flare', label: '⚠ Low time' },
  critical: { color: 'text-alarm', label: '⚠ Critical' },
  up: { color: 'text-alarm', label: '✕ Time up' },
  stopped: { color: 'text-clear', label: '✓ Timer stopped' },
}

function Clock({ className }: { className?: string }) {
  const remaining = useRemaining()
  const status = useGame((s) => s.status)
  const state = clockState(remaining, status)
  const style = CLOCK_STYLE[state]

  return (
    <div role="timer" aria-label={`Time remaining ${formatClock(remaining)}`} className={cn('text-right', style.color, className)}>
      <p
        className={cn(
          'font-mono text-[30px] font-light leading-[0.85] tracking-[-0.02em] tabular-nums sm:text-[clamp(30px,4.2vw,54px)]',
          state === 'critical' && 'fx-crit',
        )}
      >
        {formatClock(remaining)}
      </p>
      <p className="label mt-[5px] text-[9px] font-normal text-ash">{style.label}</p>
    </div>
  )
}

/** Screen readers hear a short alert at 1:00, 0:30 and 0:00. Derived, so it only changes at those moments. */
function TimeAnnouncer() {
  const remaining = useRemaining()
  const status = useGame((s) => s.status)
  const text =
    status === 'timeout' ? "Time's up." : status !== 'playing' ? '' : remaining <= 30_000 ? '30 seconds left.' : remaining <= 60_000 ? 'One minute left.' : ''
  return (
    <p className="sr-only" role="alert">
      {text}
    </p>
  )
}

/* ───────────── Level track ───────────── */

function Tracker() {
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const solved = useGame((s) => s.solved)

  return (
    <ol aria-label="Level progress" className="flex gap-3 px-[clamp(16px,3vw,44px)] pt-[clamp(10px,1.8vh,16px)] [@media(max-height:800px)]:pt-[7px]">
      {([1, 2, 3] as LevelId[]).map((l) => {
        const state = solved[l] ? 'cleared' : l === activeTab ? 'here' : l <= unlocked ? 'open' : 'locked'
        return (
          <li
            key={l}
            className={cn(
              'flex flex-1 justify-between gap-2.5 border-t-2 pt-[9px] font-mono text-[10px] uppercase tracking-[0.16em] transition-colors duration-300',
              state === 'cleared' && 'border-clear text-clear',
              state === 'here' && 'border-signal text-paper',
              state === 'open' && 'border-paper/40 text-ash',
              state === 'locked' && 'border-paper/[0.18] text-ash',
            )}
          >
            <span className="truncate">
              <span aria-hidden>{state === 'cleared' ? '✓' : state === 'here' ? '◇' : '○'} </span>0{l}. {LEVELS[l].title}
            </span>
            <span className="hidden shrink-0 sm:inline">
              {state === 'cleared' ? 'Cleared' : state === 'here' ? 'You are here' : state === 'open' ? 'Open' : 'Locked'}
            </span>
            <span className="sr-only sm:hidden">{state}</span>
          </li>
        )
      })}
    </ol>
  )
}
