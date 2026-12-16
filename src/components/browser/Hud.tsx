import { AnimatePresence, motion } from 'motion/react'
import { Check, Diamond, Lock, TriangleAlert, X } from 'lucide-react'
import { FRAGMENT_ALPHA, FRAGMENT_BETA, LEVELS, type LevelId } from '@/game/content'
import { useRemaining } from '@/game/hooks'
import { formatClock } from '@/game/rules'
import { useGame } from '@/game/store'
import { cn } from '@/lib/utils'

/** The level header: number and name, both fragments pinned like paper, and the one clock. */
export function Hud() {
  const activeTab = useGame((s) => s.activeTab)

  return (
    <header className="border-b border-line bg-gradient-to-b from-night/70 to-transparent">
      <div className="mx-auto grid max-w-[1400px] grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-8 lg:px-10 lg:py-4">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="display text-[52px] leading-none text-signal sm:text-[68px]"
              aria-hidden
            >
              0{activeTab}
            </motion.span>
          </AnimatePresence>
          <div className="min-w-0">
            <p className="label text-[11px] text-ash sm:text-[0.8125rem]">Level {activeTab} of 3</p>
            <h1 className="display mt-1 truncate text-[26px] sm:text-[40px]">The {LEVELS[activeTab].title}</h1>
          </div>
        </div>

        <Clock className="lg:order-last" />

        <div className="col-span-2 grid grid-cols-2 gap-2.5 sm:flex sm:justify-start lg:col-span-1 lg:justify-center">
          <FragmentSlot which="alpha" />
          <FragmentSlot which="beta" />
        </div>
      </div>

      <Tracker />
      <TimeAnnouncer />
    </header>
  )
}

/* ───────────── Fragments: found ones stay pinned at the top, like paper taped to the screen ───────────── */

function FragmentSlot({ which }: { which: 'alpha' | 'beta' }) {
  const has = useGame((s) => s.fragments[which])
  const data = which === 'alpha' ? FRAGMENT_ALPHA : FRAGMENT_BETA
  const letter = which === 'alpha' ? 'A' : 'B'
  const from = which === 'alpha' ? 'History' : 'Consent'
  const Icon = which === 'alpha' ? DiamondIcon : CircleIcon

  return (
    <div className="relative sm:w-48" aria-label={`Fragment ${letter}: ${has ? data.label : `not found yet (from level ${from})`}`}>
      <AnimatePresence mode="wait" initial={false}>
        {has ? (
          <motion.div
            key="has"
            initial={{ opacity: 0, y: -14, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: which === 'alpha' ? -1 : 0.8 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="paper-slip relative px-3 py-2"
            aria-hidden
          >
            <span className="absolute -top-1.5 left-1/2 h-3 w-10 -translate-x-1/2 rotate-[-4deg] bg-paper/50 shadow-sm" />
            <p className="label flex items-center gap-1.5 text-[11px] text-void">
              <Icon /> Fragment {letter}
            </p>
            <p className="mt-0.5 truncate font-mono text-lg font-medium tracking-[0.12em]">{data.label}</p>
          </motion.div>
        ) : (
          <motion.div
            key="none"
            className={cn('border px-3 py-2', which === 'alpha' ? 'border-signal/80' : 'border-lilac/80')}
            aria-hidden
          >
            <p className={cn('label flex items-center gap-1.5 text-[11px]', which === 'alpha' ? 'text-signal' : 'text-lilac')}>
              <Icon /> Fragment {letter}
            </p>
            <p className="mt-0.5 font-mono text-lg tracking-[0.3em] text-ash">? ? ?</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const DiamondIcon = () => <Diamond className="size-3" strokeWidth={2.5} aria-hidden />
const CircleIcon = () => <span className="inline-block size-3 rounded-full border-2 border-current" aria-hidden />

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

const CLOCK_STYLE: Record<ClockState, { color: string; label: string; icon?: typeof X }> = {
  idle: { color: 'text-paper', label: 'Time left / not started' },
  normal: { color: 'text-paper', label: 'Time left' },
  low: { color: 'text-flare', label: 'Low time', icon: TriangleAlert },
  critical: { color: 'text-alarm', label: 'Critical', icon: TriangleAlert },
  up: { color: 'text-alarm', label: 'Time up', icon: X },
  stopped: { color: 'text-clear', label: 'Timer stopped', icon: Check },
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
          'font-mono text-[44px] font-light leading-none tabular-nums tracking-tight sm:text-[64px] lg:text-[72px]',
          state === 'up' && 'drop-shadow-[0_0_18px_rgb(255_92_122/0.55)]',
        )}
      >
        {formatClock(remaining)}
      </p>
      <p className="label mt-1 flex items-center justify-end gap-1.5 text-[11px]">
        {style.icon && <style.icon className="size-3.5" aria-hidden />}
        {style.label}
      </p>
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

/* ───────────── Level tracker ───────────── */

function Tracker() {
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const solved = useGame((s) => s.solved)

  return (
    <ol aria-label="Level progress" className="mx-auto hidden max-w-[1400px] grid-cols-3 gap-6 px-6 pb-3 md:grid lg:gap-8 lg:px-10">
      {([1, 2, 3] as LevelId[]).map((l) => {
        const state = solved[l] ? 'cleared' : l === activeTab ? 'here' : l <= unlocked ? 'open' : 'locked'
        return (
          <li
            key={l}
            className={cn(
              'flex items-center justify-between gap-3 border-t-2 pt-2.5 transition-colors duration-300',
              state === 'cleared' && 'border-clear',
              state === 'here' && 'border-signal',
              state === 'open' && 'border-paper/50',
              state === 'locked' && 'border-line',
            )}
          >
            <span
              className={cn(
                'label flex items-center gap-2 text-[11px] sm:text-xs',
                state === 'cleared' && 'text-clear',
                state === 'here' && 'text-paper',
                state === 'open' && 'text-ash',
                state === 'locked' && 'text-faint',
              )}
            >
              {/* The lock cracks open, then the level arrives: 400 ms. */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={state === 'locked' ? 'lock' : state === 'cleared' ? 'check' : 'open'}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.5, rotate: -25 }}
                  transition={{ duration: 0.2 }}
                  className="grid place-items-center"
                  aria-hidden
                >
                  {state === 'locked' ? (
                    <Lock className="size-3.5" />
                  ) : state === 'cleared' ? (
                    <Check className="size-3.5" strokeWidth={2.5} />
                  ) : (
                    <Diamond className={cn('size-3.5', state === 'here' && 'text-signal')} strokeWidth={2.5} />
                  )}
                </motion.span>
              </AnimatePresence>
              0{l}. {LEVELS[l].title}
            </span>
            <span className={cn('text-sm', state === 'cleared' ? 'text-clear' : state === 'locked' ? 'text-faint' : 'text-ash')}>
              {state === 'cleared' ? 'Cleared' : state === 'here' ? 'You are here' : state === 'open' ? 'Open' : 'Locked'}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
