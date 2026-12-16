import { AnimatePresence, motion } from 'motion/react'
import { Check, KeyRound, Lock, Timer } from 'lucide-react'
import { FRAGMENT_ALPHA, FRAGMENT_BETA, LEVELS, type LevelId } from '@/game/content'
import { useRemaining } from '@/game/hooks'
import { formatClock } from '@/game/rules'
import { useGame } from '@/game/store'
import { cn } from '@/lib/utils'

export function Hud() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-abyss/60 px-3 py-2 sm:px-4">
      <LevelStepper />
      <div className="order-3 flex w-full min-w-0 gap-2 sm:order-none sm:w-auto sm:flex-1 sm:justify-center">
        <FragmentSlot which="alpha" />
        <FragmentSlot which="beta" />
      </div>
      <Clock />
    </div>
  )
}

function LevelStepper() {
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const solved = useGame((s) => s.solved)

  return (
    <div className="flex items-center gap-3">
      <p className="text-sm">
        <span className="text-faint">Level </span>
        <span className="font-semibold tabular-nums">{activeTab}</span>
        <span className="text-faint"> / 3</span>
        <span className="sr-only">: {LEVELS[activeTab].title}</span>
      </p>
      <ol className="flex items-center gap-1" aria-label="Progress">
        {([1, 2, 3] as LevelId[]).map((l) => {
          const state = solved[l] ? 'solved' : l <= unlocked ? 'open' : 'locked'
          return (
            <li key={l} className="flex items-center gap-1">
              <span
                className={cn(
                  'grid size-6 place-items-center rounded-full border text-[10px] font-bold transition-all',
                  state === 'solved' && 'border-mint bg-mint text-void',
                  state === 'open' && 'border-violet text-violet',
                  state === 'locked' && 'border-line text-faint',
                  l === activeTab && 'ring-2 ring-violet/40 ring-offset-2 ring-offset-abyss',
                )}
                aria-label={`Level ${l} ${state}`}
              >
                {state === 'solved' ? <Check className="size-3" strokeWidth={3} /> : state === 'locked' ? <Lock className="size-2.5" /> : l}
              </span>
              {l < 3 && <span className={cn('h-0.5 w-3 rounded-full sm:w-5', solved[l] ? 'bg-mint' : 'bg-line')} aria-hidden />}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function FragmentSlot({ which }: { which: 'alpha' | 'beta' }) {
  const has = useGame((s) => s.fragments[which])
  const data = which === 'alpha' ? FRAGMENT_ALPHA : FRAGMENT_BETA
  const symbol = which === 'alpha' ? 'α' : 'β'
  const from = which === 'alpha' ? 'History' : 'Consent'

  return (
    <div
      className={cn(
        'relative flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-xl border px-2.5 py-1.5 sm:max-w-56 sm:flex-none',
        has ? 'border-mint/40 bg-mint/[0.07]' : 'border-dashed border-line-strong',
      )}
      aria-label={`Fragment ${symbol}: ${has ? data.label : `not found yet (from level ${from})`}`}
    >
      <span
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-lg font-mono text-sm font-bold',
          has ? 'bg-mint text-void' : 'bg-raised text-faint',
        )}
        aria-hidden
      >
        {symbol}
      </span>
      <AnimatePresence mode="wait" initial={false}>
        {has ? (
          <motion.div
            key="has"
            initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            className="min-w-0"
            aria-hidden
          >
            <p className="truncate font-mono text-sm font-semibold tracking-wider text-mint">{data.label}</p>
            <p className="truncate text-[10px] text-faint">{data.caption}</p>
          </motion.div>
        ) : (
          <motion.div key="none" className="min-w-0" aria-hidden>
            <p className="flex items-center gap-1 text-xs text-mute">
              <KeyRound className="size-3" /> Fragment {symbol}
            </p>
            <p className="truncate text-[10px] text-faint">Locked · from {from}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Clock() {
  const remaining = useRemaining()
  const status = useGame((s) => s.status)
  const danger = remaining <= 60_000 && status === 'playing'
  const critical = remaining <= 10_000 && status === 'playing'

  return (
    <div
      role="timer"
      aria-label={`Time remaining ${formatClock(remaining)}`}
      className={cn(
        'ml-auto flex items-center gap-2 rounded-xl border px-3 py-1.5 transition-colors',
        danger ? 'border-rose/50 bg-rose/10 text-rose' : 'border-line bg-panel text-ink',
        critical && 'animate-pulse',
      )}
    >
      <Timer className="size-4" aria-hidden />
      <span className="font-mono text-xl font-semibold tabular-nums leading-none">{formatClock(remaining)}</span>
      {danger && <span className="text-[10px] font-bold tracking-widest">HURRY</span>}
    </div>
  )
}
