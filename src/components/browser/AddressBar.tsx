import { AnimatePresence, motion } from 'motion/react'
import { CornerDownLeft, Eye, Lock, LockOpen, ShieldAlert, TriangleAlert } from 'lucide-react'
import { forwardRef, useEffect, useState, type FormEvent } from 'react'
import { LEVELS, TRACKER_DOMAINS } from '@/game/content'
import { useGame } from '@/game/store'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export const AddressBar = forwardRef<HTMLInputElement>(function AddressBar(_, ref) {
  const activeTab = useGame((s) => s.activeTab)
  const status = useGame((s) => s.status)
  const submitAddress = useGame((s) => s.submitAddress)
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const [feedback, setFeedback] = useState<{ id: number; text: string } | null>(null)

  useEffect(() => {
    if (!feedback) return
    const id = window.setTimeout(() => setFeedback(null), 5200)
    return () => window.clearTimeout(id)
  }, [feedback])

  const url = LEVELS[activeTab].url
  const finalLevel = activeTab === 3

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
          'flex h-10 items-center gap-1 rounded-full border bg-abyss pl-1 pr-1.5 transition-colors',
          focused ? 'border-mint/60 shadow-[0_0_0_3px_rgb(94_234_212/0.12)]' : 'border-line hover:border-line-strong',
          finalLevel && !focused && 'border-violet/50',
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
          placeholder={finalLevel ? 'Type the way out…' : url}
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
            'h-full min-w-0 flex-1 bg-transparent px-1 font-mono text-sm text-ink outline-none placeholder:text-mute',
            finalLevel && 'placeholder:text-violet/80',
          )}
        />
        <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint md:inline" aria-hidden>
          Ctrl L
        </kbd>
        <button
          type="submit"
          aria-label="Go"
          className="grid size-7 place-items-center rounded-full text-mute hover:bg-raised hover:text-ink"
        >
          <CornerDownLeft className="size-3.5" />
        </button>
      </form>

      <div aria-live="assertive" className="absolute inset-x-0 top-full z-40 mt-2">
        <AnimatePresence>
          {feedback && (
            <motion.div
              key={feedback.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-start gap-2.5 rounded-xl border border-rose/40 bg-[#1d1220]/95 px-3.5 py-2.5 text-sm text-ink shadow-2xl backdrop-blur"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-rose" aria-hidden />
              <span>{feedback.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
})

/** The padlock: "site info". On the consent level it reveals the tracker domains (a clue). */
function SiteInfo() {
  const activeTab = useGame((s) => s.activeTab)
  const revealClue = useGame((s) => s.revealClue)
  const found = useGame((s) => s.clues.padlock)
  const onConsent = activeTab === 2

  return (
    <Popover
      onOpenChange={(open) => {
        if (open && onConsent) revealClue('padlock', 'Checked the padlock: 4 tracker domains on loop://consent')
      }}
    >
      <PopoverTrigger asChild>
        <button
          aria-label="View site information"
          className={cn(
            'relative grid size-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-raised',
            onConsent ? 'text-amber' : 'text-mute',
          )}
        >
          {onConsent ? <ShieldAlert className="size-4" /> : activeTab === 3 ? <LockOpen className="size-4" /> : <Lock className="size-4" />}
          {onConsent && !found && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-amber" aria-hidden />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="space-y-3">
        <div>
          <p className="font-mono text-xs text-faint">{LEVELS[activeTab].url}</p>
          <p className="mt-1 font-semibold">
            {onConsent ? 'This page is watching you' : activeTab === 3 ? 'Connection: unstable' : 'Connection is looped'}
          </p>
        </div>
        {onConsent ? (
          <>
            <p className="text-mute">Requests from this page are sent to {TRACKER_DOMAINS.length} tracker domains:</p>
            <ul className="space-y-1.5">
              {TRACKER_DOMAINS.map((d) => (
                <li key={d} className="flex items-center gap-2 rounded-lg border border-amber/25 bg-amber/5 px-2.5 py-1.5">
                  <Eye className="size-4 text-amber" aria-hidden />
                  <span className="font-mono text-sm">{d}</span>
                  <span className="ml-auto rounded bg-amber/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber">
                    TRACKER
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : activeTab === 3 ? (
          <p className="text-mute">
            LOOP cannot show the real address of this page. It looks like someone encrypted it.
          </p>
        ) : (
          <p className="text-mute">
            Every request from this tab is redirected to <span className="font-mono text-ink">loop://home</span>. No
            trackers on this page… yet.
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
