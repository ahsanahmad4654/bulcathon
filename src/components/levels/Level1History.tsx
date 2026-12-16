import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, ChevronLeft, ChevronRight, MousePointer2, Pause, Play, RotateCcw, TriangleAlert } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FRAGMENT_A, GHOST_REPLAY, HISTORY_PAGES } from '@/game/content'
import { visitsUpTo } from '@/game/rules'
import { sfx } from '@/game/sfx'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CodeField } from './CodeField'
import { LevelFrame, Reward, type Feedback } from './LevelFrame'

const STEP_MS = 850
const LAST = GHOST_REPLAY.length
const PAGE = Object.fromEntries(HISTORY_PAGES.map((p) => [p.id, p]))

export function Level1History() {
  const solved = useGame((s) => s.solved[1])
  const status = useGame((s) => s.status)
  const activeTab = useGame((s) => s.activeTab)
  const submitVisits = useGame((s) => s.submitVisits)
  const setTab = useGame((s) => s.setTab)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [code, setCode] = useState('')
  const [wrongKey, setWrongKey] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)

  const live = status === 'playing' && activeTab === 1 && !solved
  // The tape stops by itself at the last visit.
  const isPlaying = playing && step < LAST

  // The tape plays one visit at a time. It pauses when you leave the tab.
  useEffect(() => {
    if (!isPlaying || !live) return
    const id = window.setInterval(() => setStep((s) => Math.min(LAST, s + 1)), STEP_MS)
    return () => window.clearInterval(id)
  }, [isPlaying, live])

  // What a step does to the browser itself: the ghost's address shows in the address bar,
  // and every exit "closes" the tab, which snaps straight back open.
  const prevStep = useRef(0)
  useEffect(() => {
    const { setGhostUrl, ghostClose, revealClue } = useGame.getState()
    const forward = step > prevStep.current
    prevStep.current = step
    if (step === 0 || solved) {
      setGhostUrl(null)
      return
    }
    const page = PAGE[GHOST_REPLAY[step - 1].page]
    setGhostUrl(page.url)
    if (forward) {
      sfx.click()
      if (page.exit) ghostClose()
    }
    if (step === LAST) {
      revealClue('replay', `Watched the whole replay: ${LAST} visits`)
    }
  }, [step, solved])

  // Leaving the tab or the run clears the ghost from the address bar.
  useEffect(() => {
    if (!live) useGame.getState().setGhostUrl(null)
    else if (step > 0) useGame.getState().setGhostUrl(PAGE[GHOST_REPLAY[step - 1].page].url)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live])

  const togglePlay = () => {
    if (step === LAST) {
      setStep(0)
      setPlaying(true)
    } else setPlaying(!isPlaying)
  }

  const check = () => {
    const result = submitVisits(code)
    if (!result) return
    if (!result.ok) {
      setFeedback({ id: Date.now(), text: result.message })
      setWrongKey(Date.now())
    } else setFeedback(null)
  }

  const current = step > 0 ? GHOST_REPLAY[step - 1] : null

  return (
    <LevelFrame
      level={1}
      question="Read the history."
      story={
        <>
          The tab remembers every way out you tried. Play the replay and watch <span className="text-paper">yourself</span>{' '}
          try. Count how many times you visited each exit, in order.
        </>
      }
      puzzleTitle="Browsing history"
      puzzleNote="Replay: last session"
      onCheck={check}
      feedback={feedback}
      action={
        <div className="space-y-5">
          <CodeField
            id="visits"
            label="Three digits"
            kind="digit"
            value={code}
            onChange={(v) => {
              setCode(v)
              setWrongKey(null)
            }}
            onSubmit={check}
            wrongKey={wrongKey}
            disabled={status !== 'playing'}
          />
          <Button className="w-full sm:w-auto" onClick={check} disabled={status !== 'playing' || code.length < 3}>
            Check <ArrowRight aria-hidden />
          </Button>
        </div>
      }
      reward={
        solved ? (
          <Reward
            letter="A"
            label={FRAGMENT_A.label}
            caption="Exit 1 four times, Exit 2 twice, Exit 3 three times. Three numbers. They are not a code. They are positions."
            next="Open level 2"
            onNext={() => setTab(2)}
          />
        ) : undefined
      }
    >
      <ReplayTape
        step={step}
        playing={isPlaying && live}
        disabled={!live}
        onToggle={togglePlay}
        onStep={(n) => {
          setPlaying(false)
          setStep(Math.max(0, Math.min(LAST, n)))
        }}
        currentText={current ? `${current.time}  ${PAGE[current.page].url}` : 'Press play. The tab kept a recording.'}
      />
      <HistoryList step={solved ? LAST : step} solved={solved} />
      <details className="group mt-3 text-sm text-ash">
        <summary className="label flex min-h-11 cursor-pointer items-center gap-2 text-[11px] hover:text-paper">
          <ChevronRight className="size-3.5 transition-transform group-open:rotate-90" aria-hidden />
          Replay transcript, as text
        </summary>
        <ol className="mt-2 grid gap-x-8 font-mono text-[13px] sm:grid-cols-2">
          {GHOST_REPLAY.map((s, i) => (
            <li key={i} className={cn('py-0.5', i < step ? 'text-paper' : 'text-faint')}>
              {s.time} {PAGE[s.page].url}
            </li>
          ))}
        </ol>
      </details>
    </LevelFrame>
  )
}

/* ───────────── The tape: play, pause, step, scrub ───────────── */

function ReplayTape({
  step,
  playing,
  disabled,
  onToggle,
  onStep,
  currentText,
}: {
  step: number
  playing: boolean
  disabled: boolean
  onToggle: () => void
  onStep: (n: number) => void
  currentText: string
}) {
  const done = step === LAST
  return (
    <div className="mb-3.5 border border-lilac/40 bg-lilac/[0.04] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="label flex items-center gap-2 text-[11px] text-lilac">
          <span className={cn('inline-block size-2 rounded-full border-2 border-current', playing && 'bg-lilac')} aria-hidden />
          {playing ? 'Replaying' : done ? 'Replay ended' : 'Replay'} / you, from before
        </p>
        <p className="ml-auto font-mono text-xs text-ash">
          Visit {step} of {LAST}
        </p>
      </div>
      <p aria-live="polite" className="mt-2 min-h-6 truncate font-mono text-[15px] text-paper">
        {currentText}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={onToggle}
          disabled={disabled}
          aria-label={playing ? 'Pause replay' : done ? 'Replay again from the start' : 'Play replay'}
          className="border-lilac/70 text-paper hover:border-lilac"
        >
          {playing ? <Pause /> : done ? <RotateCcw /> : <Play />}
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onStep(step - 1)} disabled={disabled || step === 0} aria-label="Step back one visit">
          <ChevronLeft />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onStep(step + 1)} disabled={disabled || done} aria-label="Step forward one visit">
          <ChevronRight />
        </Button>
        <label className="flex min-w-0 flex-1 items-center gap-3">
          <span className="sr-only">Scrub the replay</span>
          <span className="hidden font-mono text-xs text-faint sm:inline" aria-hidden>
            {GHOST_REPLAY[0].time}
          </span>
          <input
            type="range"
            min={0}
            max={LAST}
            value={step}
            disabled={disabled}
            onChange={(e) => onStep(Number(e.target.value))}
            aria-valuetext={step === 0 ? 'Start of the replay' : `Visit ${step} of ${LAST}, ${GHOST_REPLAY[step - 1].time}`}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-[var(--color-lilac)] disabled:cursor-default"
          />
          <span className="hidden font-mono text-xs text-faint sm:inline" aria-hidden>
            {GHOST_REPLAY[LAST - 1].time}
          </span>
        </label>
      </div>
    </div>
  )
}

/* ───────────── The history list, with the ghost cursor on top ───────────── */

function HistoryList({ step, solved }: { step: number; solved: boolean }) {
  const reduced = useReducedMotion()
  const listRef = useRef<HTMLOListElement>(null)
  const rowRefs = useRef<Record<string, HTMLLIElement | null>>({})
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const current = step > 0 && !solved ? GHOST_REPLAY[step - 1].page : null

  // Move the ghost cursor to the row it is visiting.
  useLayoutEffect(() => {
    const row = current ? rowRefs.current[current] : null
    if (!row || !listRef.current) return setPos(null)
    setPos({ top: row.offsetTop + row.offsetHeight / 2 - 4, left: Math.min(260, row.offsetWidth * 0.45) })
  }, [current])

  return (
    <ol ref={listRef} className="relative flex flex-col gap-[3px]" aria-label="Browsing history">
      {HISTORY_PAGES.map((p) => {
        const visits = visitsUpTo(p.id, step)
        const here = p.id === current
        return (
          <li
            key={p.id}
            ref={(el) => {
              rowRefs.current[p.id] = el
            }}
            className={cn(
              'grid min-h-[52px] grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 border border-transparent bg-paper/[0.035] px-3 py-1.5 transition-colors duration-200 sm:gap-4 sm:px-4',
              p.exit && 'border-l-2 border-l-signal/45',
              here && 'border-lilac/50 bg-lilac/[0.08]',
              solved && p.exit && 'border-signal/40 bg-signal/[0.08]',
            )}
          >
            <span className="font-mono text-xs tabular-nums text-ash">{p.time}</span>
            <span className="min-w-0 py-1">
              <span className="block truncate text-[15px] font-semibold">{p.title}</span>
              <span className="mt-0.5 block truncate font-mono text-[11px] text-ash">{p.url}</span>
            </span>
            <Tally visits={visits} exit={p.exit} solved={solved} replayed={step > 0} />
          </li>
        )
      })}

      {pos && (
        <motion.div
          className="pointer-events-none absolute z-10 flex items-start gap-1 text-lilac"
          initial={false}
          animate={{ top: pos.top, left: pos.left, opacity: 0.9 }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 180, damping: 22 }}
          aria-hidden
        >
          <motion.span
            key={step}
            initial={reduced ? false : { scale: 0.6, opacity: 0.9 }}
            animate={{ scale: 2.4, opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="absolute -left-2 -top-2 size-5 rounded-full border border-lilac"
          />
          <MousePointer2 className="size-5 fill-lilac/30" />
          <span className="mt-4 whitespace-nowrap font-mono text-[11px]">you, before</span>
        </motion.div>
      )}
    </ol>
  )
}

/** Tally marks, drawn as the ghost visits. A symbol and a word, never colour alone. */
function Tally({ visits, exit, solved, replayed }: { visits: number; exit: boolean; solved: boolean; replayed: boolean }) {
  if (solved && exit) {
    return (
      <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-signal">
        <TriangleAlert className="size-4" aria-hidden /> Visited {visits} times
      </span>
    )
  }
  if (!replayed) return <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ash">{exit ? 'Look closer' : 'Not an exit'}</span>
  return (
    <span className="flex items-center gap-2">
      <span className="sr-only">Visited {visits} {visits === 1 ? 'time' : 'times'} so far</span>
      <span className="flex h-6 items-center gap-[5px]" aria-hidden>
        {visits === 0 ? (
          <span className="text-sm text-faint">—</span>
        ) : (
          Array.from({ length: visits }, (_, i) => (
            <motion.span
              key={i}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.2 }}
              className={cn('block h-6 w-[3px] origin-bottom', exit ? 'bg-paper' : 'bg-ash/60')}
            />
          ))
        )}
      </span>
    </span>
  )
}
