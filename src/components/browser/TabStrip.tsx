import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, Lock, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { EXTRA_TABS, HOME_URL, LEVELS, type LevelId } from '@/game/content'
import { useGame } from '@/game/store'
import { cn } from '@/lib/utils'

const CLOSE_LINES = ['It always does.', 'The × does nothing here.', 'Tabs do not close here. They multiply.']

/** The traffic lights. Decoration: this window has no way to close. */
export function Dots({ className }: { className?: string }) {
  return (
    <span className={cn('hidden items-center gap-[7px] self-center pb-1 pl-1 pr-3 md:flex', className)} aria-hidden>
      <i className="block size-[11px] rounded-full bg-alarm" />
      <i className="block size-[11px] rounded-full bg-flare" />
      <i className="block size-[11px] rounded-full bg-clear" />
    </span>
  )
}

const tabBase =
  'group relative flex h-9 min-w-0 items-center gap-2 rounded-t-[9px] pl-3 pr-1.5 text-[12.5px] whitespace-nowrap transition-colors [@media(max-height:800px)]:h-[31px]'

/** Row 1 of the fake browser: the level tabs (which never close), the endless "+ 99 more" and a new tab that is the same tab. */
export function TabStrip() {
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const solved = useGame((s) => s.solved)
  const setTab = useGame((s) => s.setTab)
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
    toast('The tab reopened itself.', { description: CLOSE_LINES[closes % CLOSE_LINES.length] })
    setCloses((n) => n + 1)
    window.setTimeout(() => setReopening(null), 650)
  }

  const tryNewTab = () => {
    setGhostTab(true)
    toast(`+ ${tabsLeft} more tabs.`, { description: `Make it ${tabsLeft + 1}. It is the same tab. It is always the same tab.` })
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
    <div className="flex items-end gap-0.5 overflow-hidden px-2.5 pt-2 [@media(max-height:800px)]:px-2 [@media(max-height:800px)]:pt-[5px]">
      <Dots />
      <div role="tablist" aria-label="Levels" className="flex min-w-0 items-end gap-0.5">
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
                tabBase,
                active
                  ? 'min-w-[7.5rem] flex-none bg-chrome-2 font-semibold text-paper shadow-[inset_0_2px_0_var(--color-signal),0_-1px_10px_rgba(0,0,0,0.5)] sm:min-w-[168px] sm:max-w-[280px]'
                  : 'w-11 shrink-0 text-ash hover:bg-paper/[0.07] hover:text-paper sm:w-auto sm:max-w-[215px]',
                locked && 'opacity-70',
              )}
            >
              <button
                role="tab"
                id={`tab-${level}`}
                aria-selected={active}
                aria-controls={`panel-${level}`}
                aria-disabled={locked}
                aria-label={`Level ${level}: ${LEVELS[level].title}${locked ? ' (locked)' : done ? ' (cleared)' : ''}`}
                onClick={() => clickTab(level)}
                className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-t-[9px] text-left outline-offset-[-3px]"
              >
                <span
                  className={cn(
                    'grid size-[13px] shrink-0 place-items-center rounded-[3px] font-mono text-[8px] leading-none',
                    active ? 'bg-signal text-void' : locked ? 'bg-paper/15 text-ash' : done ? 'bg-clear text-void' : 'bg-violet text-white',
                  )}
                  aria-hidden
                >
                  {locked ? <Lock className="size-2" strokeWidth={3} /> : done ? <Check className="size-2.5" strokeWidth={3.5} /> : level}
                </span>
                <span className={cn('min-w-0 truncate', !active && 'hidden sm:inline')}>
                  0{level} The {LEVELS[level].title}
                </span>
              </button>
              {!locked && (
                <button
                  aria-label={`Close ${LEVELS[level].title} tab`}
                  onClick={() => tryClose(level)}
                  className={cn(
                    'grid size-6 shrink-0 place-items-center rounded-full leading-none outline-offset-[-2px] hover:bg-paper/[0.18]',
                    !active && 'hidden sm:grid',
                  )}
                >
                  <X className="size-3" />
                </button>
              )}
            </motion.div>
          )
        })}
      </div>

      <AnimatePresence>
        {ghostTab && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 150, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className={cn(tabBase, 'shrink-0 overflow-hidden bg-paper/[0.05] font-mono text-[11px] text-faint')}
            aria-hidden
          >
            <span className="truncate">{HOME_URL}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={tryNewTab}
        aria-label={`New tab. ${tabsLeft} more tabs are open.`}
        className={cn(
          'mb-[3px] ml-1 h-[30px] shrink-0 self-center whitespace-nowrap rounded-[7px] border border-dashed border-chrl px-[11px] font-mono text-[11px] tabular-nums transition-colors hover:border-alarm/60 [@media(max-height:800px)]:h-[26px]',
          tabsLeft === 0 ? 'text-clear' : 'text-ash hover:text-alarm',
        )}
      >
        {tabsLeft === 0 ? '0 more' : `+ ${tabsLeft} more`}
      </button>
      <button
        onClick={tryNewTab}
        aria-hidden
        tabIndex={-1}
        className="mb-[3px] hidden size-[30px] shrink-0 place-items-center self-center rounded-full text-ash hover:bg-paper/[0.12] hover:text-paper sm:grid"
      >
        <Plus className="size-4" />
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

/** A still copy of the browser chrome for the escape screen: one tab, one address, nothing to click. */
export function StaticChrome({ title, url, tabs = '0 more' }: { title: string; url: string; tabs?: string }) {
  return (
    <div className="relative z-10 flex-none border-b border-chrl bg-chrome" aria-hidden>
      <div className="flex items-end gap-0.5 px-2.5 pt-2">
        <Dots />
        <div className={cn(tabBase, 'min-w-[168px] flex-none bg-chrome-2 pr-3 font-semibold text-paper shadow-[inset_0_2px_0_var(--color-signal)]')}>
          <span className="grid size-[13px] place-items-center rounded-[3px] bg-signal font-mono text-[8px] text-void">D</span>
          {title}
        </div>
        <span className="mb-[3px] ml-1 self-center whitespace-nowrap rounded-[7px] border border-dashed border-chrl px-[11px] py-1.5 font-mono text-[11px] text-clear">
          {tabs}
        </span>
      </div>
      <div className="flex items-center gap-1.5 bg-chrome-2 px-3 py-[7px]">
        <span className="flex h-[34px] min-w-0 flex-1 items-center gap-2.5 rounded-[17px] bg-void px-[13px] font-mono text-[12.5px]">
          <Check className="size-3.5 shrink-0 text-clear" />
          <span className="truncate">
            <span className="text-ash">deadlink://</span>
            {url.replace(/^deadlink:\/\//, '')}
          </span>
        </span>
      </div>
    </div>
  )
}
