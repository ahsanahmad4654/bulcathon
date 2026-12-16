import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, Lock, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { EXTRA_TABS, HOME_URL, LEVELS, type LevelId } from '@/game/content'
import { useGame } from '@/game/store'
import { Wordmark } from '@/components/brand/Mark'
import { cn } from '@/lib/utils'

const CLOSE_LINES = ['the tab reopened itself.', 'the × does nothing here.', 'tabs do not close here. they multiply.']

/** Row 1 of the fake browser: the brand, the level tabs (which never close) and the endless "+ 99 more tabs". */
export function TabStrip() {
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const solved = useGame((s) => s.solved)
  const setTab = useGame((s) => s.setTab)
  const say = useGame((s) => s.say)
  const glitchNow = useGame((s) => s.glitchNow)
  const [reopening, setReopening] = useState<LevelId | null>(null)
  const [closes, setCloses] = useState(0)
  const [ghostTab, setGhostTab] = useState(false)
  const ghostCloses = useGame((s) => s.ghost.closes)
  const ending = useGame((s) => s.status === 'escaped')
  const reduced = useReducedMotion()
  const tabsLeft = useTabCountdown(ending, EXTRA_TABS + ghostCloses)

  // The level 1 replay: every time the ghost picks an exit, this tab closes and snaps back open.
  const lastCloses = useRef(ghostCloses)
  useEffect(() => {
    if (ghostCloses > lastCloses.current) {
      setReopening(activeTab)
      const id = window.setTimeout(() => setReopening(null), 650)
      lastCloses.current = ghostCloses
      return () => window.clearTimeout(id)
    }
    lastCloses.current = ghostCloses
  }, [ghostCloses, activeTab])

  const tryClose = (level: LevelId) => {
    setReopening(level)
    glitchNow()
    say(CLOSE_LINES[closes % CLOSE_LINES.length])
    setCloses((n) => n + 1)
    window.setTimeout(() => setReopening(null), 650)
  }

  const tryNewTab = () => {
    setGhostTab(true)
    say('a new tab. it is the same tab. it is always the same tab.')
    window.setTimeout(() => {
      setGhostTab(false)
      glitchNow()
    }, 900)
  }

  const clickTab = (level: LevelId) => {
    const ok = setTab(level)
    if (!ok && level > unlocked) {
      toast(`Level ${level} is locked`, {
        description: `Clear level ${level - 1} (${LEVELS[(level - 1) as LevelId].title}) to open it.`,
        icon: <Lock className="size-4" />,
      })
    }
  }

  return (
    <div className="flex h-11 items-stretch border-b border-line bg-void">
      <div className="flex shrink-0 items-center border-r border-line px-3 sm:px-5">
        <Wordmark label="Deadlink" className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
      </div>

      <div role="tablist" aria-label="Levels" className="flex min-w-0 flex-1 items-stretch overflow-x-auto scrollbar-thin">
        {([1, 2, 3] as LevelId[]).map((level) => {
          const locked = level > unlocked
          const active = level === activeTab
          const done = solved[level]
          return (
            <motion.div
              key={level}
              animate={
                ending
                  ? { scaleX: 0, opacity: 0 }
                  : reopening === level
                    ? { scaleX: [1, 0.15, 1], opacity: [1, 0.2, 1] }
                    : { scaleX: 1, opacity: 1 }
              }
              transition={ending ? (reduced ? { duration: 0 } : { delay: 0.15 * (3 - level), duration: 0.3 }) : { duration: 0.6 }}
              style={{ transformOrigin: 'left' }}
              className={cn(
                'group relative flex min-w-0 shrink-0 items-center border-r border-line text-sm transition-colors',
                'w-[6.75rem] sm:w-48',
                active ? 'bg-night text-paper' : 'text-ash hover:bg-night/60',
                locked && 'text-faint',
              )}
            >
              {active && <span className="absolute inset-x-0 top-0 h-0.5 bg-signal" aria-hidden />}
              <button
                role="tab"
                id={`tab-${level}`}
                aria-selected={active}
                aria-controls={`panel-${level}`}
                aria-disabled={locked}
                aria-label={`Level ${level}: ${LEVELS[level].title}${locked ? ' (locked)' : done ? ' (cleared)' : ''}`}
                onClick={() => clickTab(level)}
                className="flex h-full min-w-0 flex-1 items-center gap-2 pl-3 text-left outline-offset-[-3px]"
              >
                {locked ? (
                  <Lock className="size-3.5 shrink-0" aria-hidden />
                ) : done ? (
                  <Check className="size-3.5 shrink-0 text-clear" aria-hidden />
                ) : (
                  <span className="font-mono text-xs text-signal" aria-hidden>
                    0{level}
                  </span>
                )}
                <span className="truncate">{LEVELS[level].title}</span>
              </button>
              {!locked && (
                <button
                  aria-label={`Close ${LEVELS[level].title} tab`}
                  onClick={() => tryClose(level)}
                  className="mr-1 grid size-8 shrink-0 place-items-center text-faint outline-offset-[-3px] hover:bg-paper/10 hover:text-paper"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </motion.div>
          )
        })}

        <AnimatePresence>
          {ghostTab && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 150, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="flex shrink-0 items-center overflow-hidden border-r border-line bg-night px-3 font-mono text-xs text-faint"
              aria-hidden
            >
              <span className="truncate">{HOME_URL}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={tryNewTab}
        aria-label="New tab"
        className={cn(
          'shrink-0 px-3 font-mono text-xs tabular-nums outline-offset-[-3px] hover:bg-alarm/10 sm:px-5',
          tabsLeft === 0 ? 'text-clear' : 'text-alarm',
        )}
      >
        {tabsLeft === 0 ? '0' : `+ ${tabsLeft}`}
        <span className="hidden sm:inline"> more tabs</span>
      </button>
    </div>
  )
}

/** "+ 99 more tabs" runs down to 0 while the browser shuts itself down. */
function useTabCountdown(ending: boolean, from: number): number {
  const reduced = useReducedMotion()
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    if (!ending || reduced) return
    const started = Date.now()
    const id = window.setInterval(() => {
      const t = Math.min(1, (Date.now() - started) / 1400)
      setLeft(Math.round(from * (1 - t)))
      if (t >= 1) window.clearInterval(id)
    }, 40)
    return () => {
      window.clearInterval(id)
      setLeft(null)
    }
  }, [ending, from, reduced])
  if (!ending) return from
  if (reduced) return 0
  return left ?? from
}
