import { AnimatePresence, motion } from 'motion/react'
import { CornerDownLeft, Eye, Lock, LockOpen, ShieldAlert, X } from 'lucide-react'
import { forwardRef, useEffect, useState, type FormEvent } from 'react'
import { HOME_URL, LEVELS, TRACKER_DOMAINS } from '@/game/content'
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
    const id = window.setTimeout(() => setFeedback(null), 6000)
    return () => window.clearTimeout(id)
  }, [feedback])

  const url =
    status === 'timeout' ? 'deadlink://loop/you-are-still-here' : status === 'escaped' ? 'deadlink://exit/closed' : LEVELS[activeTab].url
  const finalLevel = activeTab === 3 && status === 'playing'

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
          focused ? 'border-paper' : finalLevel ? 'border-signal' : 'border-line hover:border-line-strong',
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
            'h-full min-w-0 flex-1 bg-transparent px-1 font-mono text-sm text-paper outline-none placeholder:text-ash',
            finalLevel && 'placeholder:text-signal/90',
          )}
        />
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

/** The padlock: "site info". On the consent level it reveals the tracker domains (a clue). */
function SiteInfo() {
  const activeTab = useGame((s) => s.activeTab)
  const revealClue = useGame((s) => s.revealClue)
  const found = useGame((s) => s.clues.padlock)
  const onConsent = activeTab === 2

  return (
    <Popover
      onOpenChange={(open) => {
        if (open && onConsent) revealClue('padlock', 'Checked the padlock: 4 tracker domains on the Consent page')
      }}
    >
      <PopoverTrigger asChild>
        <button
          aria-label="View site information"
          className={cn(
            'relative grid h-full w-9 shrink-0 place-items-center border-r border-line outline-offset-[-2px] transition-colors hover:bg-paper/10',
            onConsent ? 'text-flare' : 'text-ash',
          )}
        >
          {onConsent ? <ShieldAlert className="size-4" /> : activeTab === 3 ? <LockOpen className="size-4" /> : <Lock className="size-4" />}
          {onConsent && !found && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-signal" aria-hidden />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="space-y-3">
        <div>
          <p className="font-mono text-xs text-ash">{LEVELS[activeTab].url}</p>
          <p className="display mt-2 text-2xl">
            {onConsent ? 'This page is watching you' : activeTab === 3 ? 'Connection: unstable' : 'Connection is looped'}
          </p>
        </div>
        {onConsent ? (
          <>
            <p className="text-ash">Requests from this page go to {TRACKER_DOMAINS.length} tracker domains:</p>
            <ul className="divide-y divide-line border-y border-line">
              {TRACKER_DOMAINS.map((d) => (
                <li key={d} className="flex items-center gap-2 py-2">
                  <Eye className="size-4 text-flare" aria-hidden />
                  <span className="font-mono text-sm">{d}</span>
                  <span className="label ml-auto text-[10px] text-flare">⚠ Tracker</span>
                </li>
              ))}
            </ul>
          </>
        ) : activeTab === 3 ? (
          <p className="text-ash">The browser cannot show the real address of this page. Someone encrypted it.</p>
        ) : (
          <p className="text-ash">
            Every request from this tab goes back to <span className="font-mono text-paper">{HOME_URL}</span>. No trackers on
            this page. Yet.
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
