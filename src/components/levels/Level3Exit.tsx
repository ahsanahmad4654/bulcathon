import { AnimatePresence, motion } from 'motion/react'
import { ClipboardPaste, Minus, Plus, ScanText, TerminalSquare, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import { FRAGMENT_ALPHA, FRAGMENT_BETA } from '@/game/content'
import { caesar } from '@/game/rules'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LevelFrame } from './LevelFrame'

const LEAVE_LINES = [
  'LOOP: Leave? To where? You would need an address.',
  'LOOP: That button only leads back to me.',
  'LOOP: Leaving takes more than a button. It takes an address.',
]

export function Level3Exit({ focusAddress }: { focusAddress: () => void }) {
  const lens = useGame((s) => !!s.clues.extension)
  const say = useGame((s) => s.say)
  const glitchNow = useGame((s) => s.glitchNow)
  const status = useGame((s) => s.status)
  const [leaves, setLeaves] = useState(0)

  const leave = () => {
    glitchNow()
    say(LEAVE_LINES[leaves % LEAVE_LINES.length])
    setLeaves((n) => n + 1)
  }

  return (
    <LevelFrame
      level={3}
      title="This tab can't be closed. Only left."
      story={
        <>
          LOOP buried the real way out behind an address it can't redirect. It encrypted the address and split the
          secret in two. You're holding both halves. The true address is never shown. It can only be{' '}
          <strong className="text-ink">typed</strong>. Your browser also came with tools LOOP couldn't uninstall.
        </>
      }
    >
      {/* The equation: α + β = ? */}
      <section aria-label="Your fragments" className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <FragmentCard symbol="α" label={FRAGMENT_ALPHA.label} note="the key: how" />
        <span className="text-center font-mono text-2xl text-faint" aria-hidden>
          +
        </span>
        <FragmentCard symbol="β" label={FRAGMENT_BETA.label} note="the lock: what" />
        <span className="text-center font-mono text-2xl text-faint" aria-hidden>
          =
        </span>
        <button
          onClick={focusAddress}
          className="group flex h-full min-h-24 flex-col items-center justify-center rounded-2xl border border-dashed border-violet/60 bg-violet/[0.06] p-4 text-center transition-colors hover:bg-violet/[0.12]"
        >
          <span className="font-mono text-2xl font-bold tracking-[0.3em] text-violet">???????</span>
          <span className="mt-1 flex items-center gap-1.5 text-xs text-mute group-hover:text-ink">
            <TerminalSquare className="size-3.5" /> type it in the address bar
          </span>
        </button>
      </section>

      <AnimatePresence>{lens && <CaesarLens />}</AnimatePresence>

      {/* The familiar "Leave site?" dialog, turned into a trap */}
      <div className="relative mt-6 overflow-hidden rounded-2xl border border-line bg-panel/60 p-4 sm:p-5">
        <div className="mx-auto max-w-sm rounded-2xl border border-line-strong bg-chrome p-5 shadow-2xl shadow-black/50">
          <div className="mb-1 flex items-center justify-between">
            <p className="font-semibold">Leave site?</p>
            <button aria-label="Close dialog" onClick={leave} disabled={status !== 'playing'} className="grid size-8 place-items-center rounded-lg text-faint hover:bg-raised hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
          <p className="text-sm text-mute">Changes you made may not be saved. Also, you can't leave.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => say('LOOP: Good. Stay. Forever is not that long.')} disabled={status !== 'playing'}>
              Stay
            </Button>
            <Button variant="violet" size="sm" onClick={leave} disabled={status !== 'playing'}>
              Leave
            </Button>
          </div>
        </div>
      </div>

    </LevelFrame>
  )
}

function FragmentCard({ symbol, label, note }: { symbol: string; label: string; note: string }) {
  return (
    <div className="rounded-2xl border border-mint/30 bg-mint/[0.05] p-4 text-center">
      <p className="font-mono text-xs text-mint">fragment {symbol}</p>
      <p className="mt-1 font-mono text-xl font-bold tracking-[0.15em]">{label}</p>
      <p className="mt-1 text-xs text-faint">{note}</p>
    </div>
  )
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** The Caesar Lens browser extension: a shift decoder, unlocked from the Extensions menu. */
function CaesarLens() {
  const [text, setText] = useState('')
  const [shift, setShift] = useState(0)
  const out = caesar(text.toUpperCase(), shift)
  const clamp = (n: number) => Math.max(-13, Math.min(13, n))

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      aria-labelledby="lens-title"
      className="mt-6 overflow-hidden rounded-2xl border border-mint/40 bg-chrome shadow-[0_0_60px_-20px_var(--color-mint)]"
    >
      <div className="flex items-center gap-2 border-b border-line bg-mint/[0.06] px-4 py-2.5">
        <ScanText className="size-4 text-mint" aria-hidden />
        <h2 id="lens-title" className="text-sm font-semibold">
          Caesar Lens <span className="font-normal text-faint">· extension</span>
        </h2>
      </div>
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex gap-2">
          <label htmlFor="lens-input" className="sr-only">
            Text to shift
          </label>
          <input
            id="lens-input"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^a-z]/gi, '').slice(0, 16))}
            placeholder="Encrypted text"
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-void px-3 font-mono uppercase tracking-[0.2em] outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-faint focus:border-mint/60"
          />
          <Button variant="secondary" onClick={() => setText(FRAGMENT_BETA.label)} aria-label="Paste fragment β">
            <ClipboardPaste /> <span className="hidden sm:inline">Paste β</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-mute" id="shift-label">
            Shift
          </span>
          <div className="flex items-center gap-1" role="group" aria-labelledby="shift-label">
            <Button variant="secondary" size="icon" onClick={() => setShift((s) => clamp(s - 1))} aria-label="Shift back one">
              <Minus />
            </Button>
            <output
              className={cn(
                'grid h-10 w-16 place-items-center rounded-xl border font-mono text-lg font-bold tabular-nums',
                shift < 0 ? 'border-violet/50 text-violet' : shift > 0 ? 'border-amber/50 text-amber' : 'border-line text-mute',
              )}
              aria-live="polite"
              aria-label={`Shift ${shift < 0 ? 'back' : 'forward'} ${Math.abs(shift)}`}
            >
              {shift > 0 ? `+${shift}` : shift < 0 ? `◀${Math.abs(shift)}` : '0'}
            </output>
            <Button variant="secondary" size="icon" onClick={() => setShift((s) => clamp(s + 1))} aria-label="Shift forward one">
              <Plus />
            </Button>
          </div>
          <input
            type="range"
            min={-13}
            max={13}
            value={shift}
            onChange={(e) => setShift(Number(e.target.value))}
            aria-label="Shift amount"
            className="min-w-32 flex-1 accent-mint"
          />
        </div>

        {/* Alphabet strip: shows the mapping so the mechanic is understandable */}
        <div className="overflow-x-auto scrollbar-thin" aria-hidden>
          <div className="grid w-max grid-cols-[repeat(26,1.6rem)] gap-px font-mono text-xs">
            {ALPHABET.split('').map((ch) => (
              <span key={ch} className="grid h-6 place-items-center rounded-t bg-raised text-mute">
                {ch}
              </span>
            ))}
            {ALPHABET.split('').map((ch) => (
              <span key={ch + 'o'} className="grid h-6 place-items-center rounded-b bg-mint/10 text-mint">
                {caesar(ch, shift)}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-void p-4">
          <p className="mb-1 text-xs text-faint">Output</p>
          <p className="min-h-9 break-all font-mono text-2xl font-bold tracking-[0.3em] text-mint" aria-live="polite">
            {out || <span className="text-base font-normal tracking-normal text-faint">Nothing to read yet</span>}
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-faint">
          <TriangleAlert className="size-3.5" aria-hidden /> The lens only reads. Addresses still have to be typed.
        </p>
      </div>
    </motion.section>
  )
}
