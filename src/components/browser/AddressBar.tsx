import { AnimatePresence, motion } from 'motion/react'
import { CornerDownLeft, History, Lock, X } from 'lucide-react'
import { forwardRef, useEffect, useState, type FormEvent } from 'react'
import { HOME_URL, LEVELS } from '@/game/content'
import { useGame } from '@/game/store'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export const AddressBar = forwardRef<HTMLInputElement>(function AddressBar(_, ref) {
  const activeTab = useGame((s) => s.activeTab)
  const status = useGame((s) => s.status)
  const submitAddress = useGame((s) => s.submitAddress)
  const ghostUrl = useGame((s) => s.ghost.url)
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const [feedback, setFeedback] = useState<{ id: number; text: string } | null>(null)

  useEffect(() => {
    if (!feedback) return
    const id = window.setTimeout(() => setFeedback(null), 6000)
    return () => window.clearTimeout(id)
  }, [feedback])

  const url =
    status === 'timeout' ? 'deadlink://loop/you-are-still-here' : status === 'escaped' ? 'deadlink://exit/closed' : LEVELS[activeTab].url
  // During the level 1 replay the ghost drives the address bar.
  const ghosting = !!ghostUrl && !focused && !value

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const result = submitAddress(value)
    if (!result) return
    if (!result.ok) {
      setFeedback({ id: Date.now(), text: result.message })
      setValue('')
    }
  }

  return (
    <div className="relative min-w-0 flex-1">
      <form
        onSubmit={onSubmit}
        className={cn(
          'flex h-9 items-center gap-1 border bg-void pr-1 transition-colors',
          focused ? 'border-paper' : ghosting ? 'border-lilac/70' : 'border-line hover:border-line-strong',
        )}
      >
        <SiteInfo />
        <label htmlFor="address" className="sr-only">
          Address bar. Type an address and press Enter.
        </label>
        <input
          ref={ref}
          id="address"
          value={value}
          placeholder={ghosting ? ghostUrl : url}
          onChange={(e) => setValue(e.target.value)}
          onFocus={(e) => {
            setFocused(true)
            e.currentTarget.select()
          }}
          onBlur={() => setFocused(false)}
          disabled={status !== 'playing'}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className={cn(
            'h-full min-w-0 flex-1 bg-transparent px-1 font-mono text-sm text-paper outline-none placeholder:text-ash',
            ghosting && 'placeholder:text-lilac',
          )}
        />
        {ghosting && (
          <span className="label hidden shrink-0 items-center gap-1 pr-1 text-[10px] text-lilac sm:flex" aria-hidden>
            <History className="size-3" /> Replay
          </span>
        )}
        <kbd className="hidden border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint md:inline" aria-hidden>
          Ctrl L
        </kbd>
        <button
          type="submit"
          aria-label="Go"
          className="grid size-7 place-items-center text-ash outline-offset-[-2px] hover:bg-paper/10 hover:text-paper"
        >
          <CornerDownLeft className="size-3.5" />
        </button>
      </form>

      <div aria-live="assertive" className="absolute inset-x-0 top-full z-40 mt-1.5">
        <AnimatePresence>
          {feedback && (
            <motion.div
              key={feedback.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0, x: [0, -5, 5, -5, 5, 0] }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="flex items-start gap-2.5 border border-alarm/60 border-l-2 border-l-alarm bg-night px-3.5 py-2.5 text-sm text-alarm shadow-2xl"
            >
              <X className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <strong className="font-semibold">Nothing happens.</strong> {feedback.text}{' '}
                <span className="text-ash">Your fragments are safe.</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
})

/** The padlock: "site info". Every request from this tab goes nowhere. */
function SiteInfo() {
  const activeTab = useGame((s) => s.activeTab)
  const lines: Record<number, { title: string; text: string }> = {
    1: { title: 'Connection is looped', text: 'This page remembers every visit. Including yours.' },
    2: { title: 'Every link here is dead', text: 'Each saved page still acts out the error it died with.' },
    3: { title: 'Not responding', text: 'One process keeps this tab open. It will not end the normal way.' },
  }
  const info = lines[activeTab]
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          aria-label="View site information"
          className="relative grid h-full w-9 shrink-0 place-items-center border-r border-line text-ash outline-offset-[-2px] transition-colors hover:bg-paper/10"
        >
          <Lock className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="space-y-3">
        <div>
          <p className="font-mono text-xs text-ash">{LEVELS[activeTab].url}</p>
          <p className="display mt-2 text-2xl">{info.title}</p>
        </div>
        <p className="text-ash">{info.text}</p>
        <p className="text-ash">
          Every request from this tab goes back to <span className="font-mono text-paper">{HOME_URL}</span>.
        </p>
      </PopoverContent>
    </Popover>
  )
}
