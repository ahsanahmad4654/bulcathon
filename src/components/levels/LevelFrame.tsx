import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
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
    <div className="px-[clamp(16px,3vw,44px)] pb-[clamp(16px,2.4vh,26px)] pt-[clamp(14px,2.4vh,26px)] [@media(max-height:800px)]:pt-3">
      <div className="grid gap-[18px] lg:grid-cols-[minmax(0,1fr)_clamp(280px,27vw,400px)] lg:gap-x-[clamp(20px,3.4vw,56px)]">
        <section aria-labelledby={`puzzle-${level}`} className="min-w-0">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3.5 gap-y-1">
            <h2 id={`puzzle-${level}`} className="display text-[clamp(22px,2.9vw,38px)] tracking-[0.02em]">
              {puzzleTitle}
            </h2>
            <ClueCount level={level} note={puzzleNote} />
          </div>
          {children}
        </section>

        {/* Mobile: question first, action last. Desktop: one sticky column on the right. */}
        <aside className="contents lg:sticky lg:top-3 lg:flex lg:flex-col lg:gap-3.5 lg:self-start">
          <div className="order-first flex flex-col gap-2.5 lg:order-none">
            <p className="label text-[10px] font-normal text-signal">{kicker}</p>
            <h3 className="display text-[clamp(24px,2.5vw,32px)] leading-none tracking-[0.02em] text-balance">{question}</h3>
            <div className="text-[14px] leading-[1.55] text-ash">{story}</div>
          </div>

          <div className="order-last flex flex-col gap-3.5 lg:order-none">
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

function ClueCount({ level, note }: { level: LevelId; note?: string }) {
  const clues = useGame((s) => s.clues)
  const ids = LEVELS[level].clues
  const found = ids.filter((id) => clues[id]).length
  const all = found === ids.length
  return (
    <p className={cn('font-mono text-[10px] uppercase tracking-[0.16em]', all ? 'text-clear' : 'text-ash')}>
      {note && <span className="hidden sm:inline">{note} · </span>}
      {all && <span aria-hidden>✓ </span>}
      Clue {found} of {ids.length} found
    </p>
  )
}

/** Wrong answer: the line shudders twice and turns red (300 ms). Never mocks, always says what to try. */
export function FeedbackLine({ feedback }: { feedback: Feedback }) {
  return (
    <div aria-live="polite" className="min-h-[22px] text-[14px] leading-normal">
      {feedback && (
        <motion.p
          key={feedback.id}
          animate={{ x: [0, -7, 6, -4, 3, 0] }}
          transition={{ duration: 0.3 }}
          className="flex items-start gap-[9px] text-alarm"
        >
          <span aria-hidden>✕</span>
          <span>
            <b className="font-semibold">{feedback.lead ?? 'Nothing happens.'}</b> {feedback.text}{' '}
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
    <div className="flex flex-col gap-3">
      {!solved && (
        <Button variant="hint" className="self-start" onClick={onHint} aria-expanded={visible} aria-controls={`hint-${level}`}>
          <span aria-hidden>☼</span> {shown ? (visible ? 'Hide hint' : 'Show hint') : 'Hint'} <KeyCap className="font-normal">H</KeyCap>
        </Button>
      )}
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div
            id={`hint-${level}`}
            key="hint"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="note"
            aria-label="Hint"
            className="border-l-[3px] border-flare bg-flare/10 px-4 py-[13px]"
          >
            <p className="label mb-1.5 text-[9px] font-normal tracking-[0.18em] text-flare">Hint, optional</p>
            <p className="text-[14px] leading-[1.55] text-paper">{HINTS[level]}</p>
            <p className="mt-1.5 text-xs text-ash">Esc closes it.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Correct: the fragment is yours. It lands in its box, then one clear next step. */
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
  const a = letter === 'A'
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} role="status" className="flex flex-col gap-3.5">
      <p className="flex gap-[9px] text-[14px] leading-normal text-clear">
        <span aria-hidden>✓</span>
        <span>
          <b className="font-semibold">Fragment {letter} is yours.</b> {a ? 'The second tab unlocks.' : 'The last tab unlocks.'}
        </span>
      </p>
      <motion.div
        initial={{ opacity: 0, y: -16, rotate: -4 }}
        animate={{ opacity: 1, y: 0, rotate: -1.4 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.1 }}
        className="paper-slip max-w-[330px] px-[17px] py-[15px]"
      >
        <p className="label mb-2 text-[9px] font-normal tracking-[0.18em] text-[#6b5f4f]">
          {a ? '◇' : '◯'} Fragment {letter}
        </p>
        <p className="font-mono text-[30px] font-medium leading-tight tracking-[0.14em]">{label}</p>
      </motion.div>
      <p className="text-[14px] leading-[1.55] text-ash">{caption} It stays pinned at the top.</p>
      <Button onClick={onNext} className="self-start" autoFocus>
        {next} <ArrowRight aria-hidden />
      </Button>
    </motion.div>
  )
}
