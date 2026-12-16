import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Lock, Power, StickyNote, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DECOY_PROCESSES, MAX_COPIES, STICKY_NOTE, TOTAL_MS } from '@/game/content'
import { useRemaining } from '@/game/hooks'
import { sfx } from '@/game/sfx'
import { LOOP_LINES, useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CodeField } from './CodeField'
import { LevelFrame, type Feedback } from './LevelFrame'

export function Level3TaskManager() {
  const status = useGame((s) => s.status)
  const submitKillCode = useGame((s) => s.submitKillCode)
  const say = useGame((s) => s.say)
  const [code, setCode] = useState('')
  const [wrongKey, setWrongKey] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [copies, setCopies] = useState<Record<string, number>>(() => Object.fromEntries(DECOY_PROCESSES.map((p) => [p.id, 1])))
  const [ends, setEnds] = useState(0)
  const fieldRef = useRef<HTMLDivElement>(null)
  const live = status === 'playing'

  const check = () => {
    if (code.length < 3) return
    const result = submitKillCode(code)
    if (!result) return
    if (!result.ok) {
      setFeedback({ id: Date.now(), text: result.message })
      setWrongKey(Date.now())
    }
  }

  // The hydra: end a decoy and it comes back doubled. It costs nothing, and it never counts as a wrong try.
  const endDecoy = (id: string) => {
    if (!live) return
    setCopies((c) => ({ ...c, [id]: Math.min(MAX_COPIES, c[id] + 1) }))
    say(LOOP_LINES.hydra[Math.min(ends, LOOP_LINES.hydra.length - 1)])
    setEnds((n) => n + 1)
    sfx.glitch()
  }

  const endDeadlink = () => {
    say('it does not answer. it needs a kill code.')
    sfx.error()
    fieldRef.current?.querySelector('input')?.focus()
  }

  return (
    <LevelFrame
      level={3}
      kicker="The last step"
      question="Force quit."
      story={
        <>
          The link is a process, and it is not responding. Ending the others only makes more of them. Enter the three-letter{' '}
          <span className="text-paper">kill code</span> to end the link.
        </>
      }
      puzzleTitle="Task manager"
      puzzleNote="Fragment A + Fragment B"
      onCheck={check}
      feedback={feedback}
      action={
        <div className="space-y-5" ref={fieldRef}>
          <CodeField
            id="kill"
            label="Three letters"
            kind="letter"
            value={code}
            onChange={(v) => {
              setCode(v)
              setWrongKey(null)
            }}
            onSubmit={check}
            wrongKey={wrongKey}
            disabled={!live}
          />
          <Button
            variant={code.length === 3 ? 'primary' : 'outline'}
            className="w-full sm:w-auto"
            onClick={check}
            disabled={!live || code.length < 3}
            aria-label={code.length < 3 ? 'Force quit, locked until three letters are typed' : 'Force quit'}
          >
            {code.length < 3 ? <Lock aria-hidden /> : <Power aria-hidden />} Force quit
          </Button>
        </div>
      }
    >
      <ProcessTable copies={copies} onEndDecoy={endDecoy} onEndDeadlink={endDeadlink} disabled={!live} />
      <div className="mt-7 grid items-start gap-6 sm:grid-cols-[minmax(0,26rem)_1fr]">
        <Sticky />
        <p className="text-[15px] leading-relaxed text-ash sm:pt-4">
          Both fragments stay pinned at the top. You need them both. Ending the other processes changes nothing. Try it, if
          you like. The clock does not care.
        </p>
      </div>
    </LevelFrame>
  )
}

/* ───────────── The process table ───────────── */

function ProcessTable({
  copies,
  onEndDecoy,
  onEndDeadlink,
  disabled,
}: {
  copies: Record<string, number>
  onEndDecoy: (id: string) => void
  onEndDeadlink: () => void
  disabled: boolean
}) {
  const remaining = useRemaining()
  // The link eats memory as the clock runs down.
  const memory = (1.2 + ((TOTAL_MS - remaining) / TOTAL_MS) * 6.8).toFixed(1)

  const rows = DECOY_PROCESSES.flatMap((p) =>
    Array.from({ length: copies[p.id] }, (_, i) => ({ key: `${p.id}-${i}`, id: p.id, name: i === 0 ? p.name : `${p.name} (${i + 1})` })),
  )

  return (
    <div className="border-t border-line" role="table" aria-label="Processes">
      <div role="row" className="label hidden grid-cols-[minmax(0,1fr)_6rem_5.5rem_8.5rem_7rem] gap-3 border-b border-line px-4 py-2 text-[11px] text-faint sm:grid">
        <span role="columnheader">Name</span>
        <span role="columnheader">CPU</span>
        <span role="columnheader">Memory</span>
        <span role="columnheader">Status</span>
        <span role="columnheader" className="sr-only">
          Action
        </span>
      </div>

      <div
        role="row"
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-l-2 border-b-line border-l-alarm bg-[rgb(255_92_122/0.08)] px-4 py-3 sm:grid-cols-[minmax(0,1fr)_6rem_5.5rem_8.5rem_7rem]"
      >
        <span role="cell" className="text-[17px] font-semibold">
          Deadlink (1 of 1)
        </span>
        <span role="cell" className="hidden sm:block">
          <Spark hot />
        </span>
        <span role="cell" className="hidden font-mono text-sm tabular-nums text-alarm sm:block">
          {memory} GB
        </span>
        <span role="cell" className="flex items-center gap-1.5 text-sm font-semibold text-alarm">
          <TriangleAlert className="size-4" aria-hidden /> Not responding
        </span>
        <span role="cell" className="col-span-2 sm:col-span-1">
          <Button variant="outline" size="sm" onClick={onEndDeadlink} disabled={disabled} className="w-full border-alarm/60 hover:border-alarm">
            End task
          </Button>
        </span>
      </div>

      <AnimatePresence initial={false}>
        {rows.map((r) => (
          <motion.div
            key={r.key}
            role="row"
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-4 py-3 sm:grid-cols-[minmax(0,1fr)_6rem_5.5rem_8.5rem_7rem]">
              <span role="cell" className="truncate text-[17px] font-semibold">
                {r.name}
              </span>
              <span role="cell" className="hidden sm:block">
                <Spark />
              </span>
              <span role="cell" className="hidden font-mono text-sm tabular-nums text-ash sm:block">
                {r.id === 'autoplay' ? '640' : r.id === 'popup' ? '96' : '48'} MB
              </span>
              <span role="cell" className="hidden text-sm text-ash sm:block">
                Running
              </span>
              <span role="cell">
                <Button variant="outline" size="sm" onClick={() => onEndDecoy(r.id)} disabled={disabled} className="w-full" aria-label={`End task: ${r.name}`}>
                  End task
                </Button>
              </span>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

/** A tiny CPU graph. It drifts once a second; with reduced motion it holds still. */
function Spark({ hot = false }: { hot?: boolean }) {
  const reduced = useReducedMotion()
  const make = () => Array.from({ length: 12 }, () => (hot ? 70 + Math.random() * 30 : 5 + Math.random() * 30))
  const [points, setPoints] = useState(make)
  useEffect(() => {
    if (reduced) return
    const id = window.setInterval(() => setPoints((p) => [...p.slice(1), hot ? 70 + Math.random() * 30 : 5 + Math.random() * 30]), 1000)
    return () => window.clearInterval(id)
  }, [reduced, hot])
  const d = points.map((v, i) => `${(i / (points.length - 1)) * 80},${24 - (v / 100) * 22}`).join(' ')
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 80 24" className="h-6 w-16" aria-hidden>
        <polyline points={d} fill="none" stroke={hot ? 'var(--color-alarm)' : 'var(--color-ash)'} strokeWidth="1.5" />
      </svg>
      <span className={cn('sr-only')}>{hot ? 'CPU near 100 percent' : 'CPU low'}</span>
    </span>
  )
}

/* ───────────── The sticky note on the monitor ───────────── */

function Sticky() {
  const read = useGame((s) => !!s.clues['sticky-note'])
  const revealClue = useGame((s) => s.revealClue)
  return (
    <div className="paper-slip relative -rotate-[1.5deg] px-6 py-5">
      <span className="absolute -top-2 left-8 h-4 w-14 rotate-[-4deg] bg-paper/60 shadow-sm" aria-hidden />
      <p className="label text-[11px] text-void/70">Sticky note on the monitor</p>
      {read ? (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="mt-2 font-mono text-[19px] leading-relaxed">
          {STICKY_NOTE}
        </motion.p>
      ) : (
        <button
          onClick={() => revealClue('sticky-note', 'Read the sticky note on the monitor')}
          className="mt-3 flex min-h-11 w-full items-center gap-2 border border-dashed border-void/40 px-3 text-left font-mono text-sm text-void/80 hover:border-void"
        >
          <StickyNote className="size-4" aria-hidden /> It is folded over. Unfold it.
        </button>
      )}
    </div>
  )
}
