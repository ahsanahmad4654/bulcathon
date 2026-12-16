import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, Diamond, Lightbulb, X } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { HINTS, LEVELS, type LevelId } from '@/game/content'
import { useLevelKeys } from '@/game/hooks'
import { useGame } from '@/game/store'
import { Button, KeyCap } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type Feedback = { id: number; text: string; lead?: string } | null

/**
 * Every level is built the same way:
 * the puzzle on the left, and on the right "the question", one clear action and the optional hint.
 * On a phone it becomes one column: question, puzzle, then the action.
 */
export function LevelFrame({
  level,
  kicker = 'The question',
  question,
  story,
  puzzleTitle,
  puzzleNote,
  action,
  onCheck,
  feedback,
  reward,
  children,
}: {
  level: LevelId
  kicker?: string
  question: string
  story: ReactNode
  puzzleTitle: string
  puzzleNote?: string
  action?: ReactNode
  onCheck?: () => void
  feedback?: Feedback
  reward?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,25rem)] lg:gap-x-14">
        <section aria-labelledby={`puzzle-${level}`} className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
            <div className="flex items-baseline gap-3">
              <h2 id={`puzzle-${level}`} className="display text-[32px] sm:text-[44px]">
                {puzzleTitle}
              </h2>
              {puzzleNote && <span className="label hidden text-[11px] text-ash sm:inline">{puzzleNote}</span>}
            </div>
            <ClueCount level={level} />
          </div>
          {children}
        </section>

        {/* Mobile: question first, action last. Desktop: one sticky column on the right. */}
        <aside className="contents lg:sticky lg:top-8 lg:block lg:self-start">
          <div className="order-first lg:order-none">
            <p className="label text-signal">{kicker}</p>
            <h2 className="display mt-3 text-[36px] text-balance sm:text-[48px]">{question}</h2>
            <div className="mt-4 max-w-prose text-[17px] leading-[1.6] text-ash">{story}</div>
          </div>

          <div className="order-last mt-0 space-y-4 lg:order-none lg:mt-7">
            {reward ?? (
              <>
                {action}
                <FeedbackLine feedback={feedback ?? null} />
              </>
            )}
            <HintBlock level={level} onCheck={reward ? undefined : onCheck} />
          </div>
        </aside>
      </div>
    </div>
  )
}

function ClueCount({ level }: { level: LevelId }) {
  const clues = useGame((s) => s.clues)
  const ids = LEVELS[level].clues
  const found = ids.filter((id) => clues[id]).length
  const all = found === ids.length
  return (
    <p className={cn('label flex items-center gap-1.5 text-[11px]', all ? 'text-clear' : 'text-ash')}>
      {all && <Check className="size-3.5" aria-hidden />}
      Clue {found} of {ids.length} found
    </p>
  )
}

/** Wrong answer: the line shudders twice and turns red (300 ms). Never mocks, always says what to try. */
export function FeedbackLine({ feedback }: { feedback: Feedback }) {
  return (
    <div aria-live="polite" className="min-h-6 text-[15px] leading-relaxed">
      {feedback && (
        <motion.p
          key={feedback.id}
          animate={{ x: [0, -6, 6, -6, 6, 0] }}
          transition={{ duration: 0.3 }}
          className="flex items-start gap-2.5 text-alarm"
        >
          <X className="mt-1 size-4 shrink-0" aria-hidden />
          <span>
            <strong className="font-semibold">{feedback.lead ?? 'Nothing happens.'}</strong> {feedback.text}{' '}
            <span className="text-ash">Your fragments are safe.</span>
          </span>
        </motion.p>
      )}
    </div>
  )
}

/** The optional hint. H opens it, Esc closes it. A hint points. It never gives the answer. */
function HintBlock({ level, onCheck }: { level: LevelId; onCheck?: () => void }) {
  const shown = useGame((s) => s.hints[level])
  const takeHint = useGame((s) => s.takeHint)
  const solved = useGame((s) => s.solved[level])
  const [open, setOpen] = useState(true)

  const onHint = useCallback(() => {
    if (useGame.getState().solved[level]) return
    if (!useGame.getState().hints[level]) {
      takeHint(level)
      setOpen(true)
    } else setOpen((o) => !o)
  }, [level, takeHint])
  const onCloseHint = useCallback(() => setOpen(false), [])
  useLevelKeys(level, { onHint, onCloseHint, onCheck })

  const visible = shown && open

  return (
    <div className="space-y-3">
      {!solved && (
        <Button variant="hint" className="w-full" onClick={onHint} aria-expanded={visible} aria-controls={`hint-${level}`}>
          <Lightbulb aria-hidden /> {shown ? (visible ? 'Hide hint' : 'Show hint') : 'Hint'} <KeyCap>H</KeyCap>
        </Button>
      )}
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div
            id={`hint-${level}`}
            key="hint"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="note"
            aria-label="Hint"
            className="border-l-2 border-flare bg-[#22160f] px-5 py-4"
          >
            <p className="label flex items-center gap-2 text-[11px] text-flare">
              <Lightbulb className="size-3.5" aria-hidden /> Hint, optional
            </p>
            <p className="mt-2 text-[16px] leading-relaxed text-paper">{HINTS[level]}</p>
            <p className="mt-2 text-xs text-ash">Esc closes it.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Correct: the fragment is yours. It drops in like a slip of paper, then one clear next step. */
export function Reward({
  letter,
  label,
  caption,
  next,
  onNext,
}: {
  letter: 'A' | 'B'
  label: string
  caption: ReactNode
  next: string
  onNext: () => void
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} role="status" className="space-y-4">
      <div className="border-t border-clear pt-3">
        <p className="label flex items-center gap-2 text-clear">
          <Check className="size-4" aria-hidden /> Correct
        </p>
        <p className="mt-1.5 text-lg text-paper">Fragment {letter} is yours.</p>
      </div>
      <motion.div
        initial={{ opacity: 0, y: -16, rotate: -5 }}
        animate={{ opacity: 1, y: 0, rotate: -1.5 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.1 }}
        className="paper-slip relative px-5 py-4"
      >
        <span className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 rotate-[3deg] bg-paper/60 shadow-sm" aria-hidden />
        <p className="label flex items-center gap-1.5 text-[11px] text-void/70">
          {letter === 'A' ? <Diamond className="size-3" strokeWidth={2.5} /> : <span className="inline-block size-3 rounded-full border-2 border-current" />}
          Fragment {letter}
        </p>
        <p className="mt-1 font-mono text-[32px] font-medium leading-tight tracking-[0.14em]">{label}</p>
      </motion.div>
      <p className="text-[15px] leading-relaxed text-ash">{caption} It stays pinned at the top.</p>
      <Button onClick={onNext} className="w-full" autoFocus>
        {next} <ArrowRight aria-hidden />
      </Button>
    </motion.div>
  )
}
