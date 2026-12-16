import { AnimatePresence, motion } from 'motion/react'
import { Check, DoorOpen, History, Lock, Plus, ShieldAlert, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { LEVELS, type LevelId } from '@/game/content'
import { useGame } from '@/game/store'
import { cn } from '@/lib/utils'

const ICONS = { 1: History, 2: ShieldAlert, 3: DoorOpen }

const CLOSE_LINES = [
  'LOOP: Closing me? I reopened myself.',
  'LOOP: The × is decorative.',
  'LOOP: Tabs do not close here. They multiply.',
]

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

  const tryClose = (level: LevelId) => {
    setReopening(level)
    glitchNow()
    say(CLOSE_LINES[closes % CLOSE_LINES.length])
    setCloses((n) => n + 1)
    window.setTimeout(() => setReopening(null), 650)
  }

  const tryNewTab = () => {
    setGhostTab(true)
    say('LOOP: A new tab? It is the same tab. It is always the same tab.')
    window.setTimeout(() => {
      setGhostTab(false)
      glitchNow()
    }, 900)
  }

  const clickTab = (level: LevelId) => {
    const ok = setTab(level)
    if (!ok && level > unlocked) {
      toast.error(`Level ${level} is locked`, {
        description: `Solve level ${level - 1} (${LEVELS[(level - 1) as LevelId].title}) to unlock it.`,
        icon: <Lock className="size-4" />,
      })
    }
  }

  return (
    <div className="flex h-12 items-end gap-2 border-b border-line bg-abyss/80 px-2 pt-2 sm:px-3">
      {/* Window controls (decorative) */}
      <div className="mb-3.5 mr-1 hidden items-center gap-1.5 sm:flex" aria-hidden>
        <span className="size-3 rounded-full bg-rose/80" />
        <span className="size-3 rounded-full bg-amber/80" />
        <span className="size-3 rounded-full bg-mint/80" />
      </div>

      <div role="tablist" aria-label="Levels" className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto scrollbar-thin">
        {([1, 2, 3] as LevelId[]).map((level) => {
          const locked = level > unlocked
          const active = level === activeTab
          const done = solved[level]
          const Icon = locked ? Lock : done ? Check : ICONS[level]
          return (
            <motion.div
              key={level}
              layout
              animate={reopening === level ? { scaleX: [1, 0.2, 1], opacity: [1, 0.2, 1] } : { scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.6 }}
              className={cn(
                'group relative flex h-10 min-w-0 shrink-0 items-center rounded-t-xl border border-b-0 text-sm transition-colors',
                'w-[7.5rem] sm:w-44',
                active ? 'border-line bg-chrome text-ink' : 'border-transparent text-mute hover:bg-panel/70',
                locked && 'text-faint',
              )}
            >
              {active && <span className="absolute inset-x-3 -top-px h-0.5 rounded-full bg-gradient-to-r from-mint to-violet" />}
              <button
                role="tab"
                id={`tab-${level}`}
                aria-selected={active}
                aria-controls={`panel-${level}`}
                aria-disabled={locked}
                aria-label={`Level ${level}: ${LEVELS[level].title}${locked ? ' (locked)' : done ? ' (solved)' : ''}`}
                onClick={() => clickTab(level)}
                className="flex h-full min-w-0 flex-1 items-center gap-2 pl-3 text-left outline-offset-[-2px]"
              >
                <Icon
                  className={cn('size-4 shrink-0', done && 'text-mint', active && !done && 'text-violet')}
                  aria-hidden
                />
                <span className="truncate">
                  <span className="hidden font-mono text-[11px] text-faint sm:inline">L{level} · </span>
                  {locked ? 'Locked' : LEVELS[level].title}
                </span>
              </button>
              {!locked && (
                <button
                  aria-label={`Close ${LEVELS[level].title} tab`}
                  onClick={() => tryClose(level)}
                  className="mr-1.5 grid size-6 shrink-0 place-items-center rounded-md text-faint opacity-70 hover:bg-raised hover:text-ink group-hover:opacity-100"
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
              animate={{ width: 140, opacity: 1 }}
              exit={{ width: 0, opacity: 0, filter: 'blur(6px)' }}
              className="flex h-10 shrink-0 items-center overflow-hidden rounded-t-xl border border-b-0 border-line bg-panel px-3 text-sm text-faint"
              aria-hidden
            >
              <span className="truncate">loop://home</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={tryNewTab}
        aria-label="New tab"
        className="mb-1.5 grid size-8 shrink-0 place-items-center rounded-lg text-mute hover:bg-raised hover:text-ink"
      >
        <Plus className="size-4" />
      </button>
    </div>
  )
}
