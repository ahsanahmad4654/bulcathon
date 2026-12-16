import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, KeyRound, Lightbulb, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { HINTS, LEVELS, type LevelId } from '@/game/content'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'

export function LevelFrame({
  level,
  title,
  story,
  children,
}: {
  level: LevelId
  title: ReactNode
  story: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-mute">
            <span className="text-violet">Level {level}</span>
            <span aria-hidden>·</span>
            {LEVELS[level].mechanic}
          </p>
          <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <div className="mt-2 max-w-xl text-pretty text-[15px] leading-relaxed text-mute">{story}</div>
        </div>
        <HintBox level={level} />
      </header>
      {children}
    </div>
  )
}

function HintBox({ level }: { level: LevelId }) {
  const shown = useGame((s) => s.hints[level])
  const takeHint = useGame((s) => s.takeHint)
  const solved = useGame((s) => s.solved[level])

  return (
    <div className="shrink-0 sm:w-64">
      <AnimatePresence mode="wait" initial={false}>
        {shown ? (
          <motion.div
            key="hint"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            role="note"
            aria-label="Hint"
            className="rounded-2xl border border-amber/30 bg-amber/[0.06] p-3.5 text-sm leading-relaxed text-ink"
          >
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber">
              <Lightbulb className="size-3.5" /> Hint
            </p>
            {HINTS[level]}
          </motion.div>
        ) : (
          <motion.div key="btn" exit={{ opacity: 0 }}>
            <Button variant="secondary" size="sm" onClick={() => takeHint(level)} disabled={solved} className="w-full sm:w-auto">
              <Lightbulb className="text-amber" /> Need a hint?
            </Button>
            <p className="mt-1.5 text-xs text-faint sm:text-right">Optional. LOOP will notice.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Shown when a level is solved: the earned fragment + the next action. */
export function RewardCard({
  symbol,
  label,
  caption,
  next,
  onNext,
  children,
}: {
  symbol: string
  label: string
  caption: string
  next: string
  onNext: () => void
  children?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="relative mt-6 overflow-hidden rounded-2xl border border-mint/40 bg-gradient-to-br from-mint/[0.12] via-panel to-violet/[0.10] p-5 sm:p-6"
      role="status"
    >
      <Sparkles className="absolute -right-2 -top-2 size-24 text-mint/10" aria-hidden />
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-mint">
        <KeyRound className="size-3.5" /> Fragment <span className="normal-case">{symbol}</span> recovered
      </p>
      <p className="mt-2 font-mono text-3xl font-bold tracking-[0.2em] text-ink sm:text-4xl">{label}</p>
      <p className="mt-1 text-sm text-mute">{caption} It is now saved in your fragment bar.</p>
      {children}
      <Button onClick={onNext} className="mt-5" autoFocus>
        {next} <ArrowRight />
      </Button>
    </motion.div>
  )
}
