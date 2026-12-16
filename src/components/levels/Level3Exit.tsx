import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ClipboardPaste, Diamond, Minus, Plus, ScanText, TerminalSquare, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import { FRAGMENT_ALPHA, FRAGMENT_BETA } from '@/game/content'
import { caesar } from '@/game/rules'
import { useGame } from '@/game/store'
import { Button, KeyCap } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LevelFrame } from './LevelFrame'

const LEAVE_LINES = [
  'leave? to where? you would need an address.',
  'that button only leads back here.',
  'leaving takes more than a button. it takes an address.',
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
      kicker="The last step"
      question="Type the way out."
      story={
        <>
          The real exit hides behind an address the browser cannot redirect. It was encrypted and split in two, and you
          hold both halves. The address is never shown. It can only be <span className="text-paper">typed</span>. The
          browser also came with tools it could not uninstall.
        </>
      }
      puzzleTitle="The way out"
      puzzleNote="Fragment A + Fragment B"
      onCheck={focusAddress}
      action={
        <div className="space-y-2">
          <Button className="w-full" onClick={focusAddress} disabled={status !== 'playing'}>
            Go to the address bar <ArrowRight aria-hidden />
          </Button>
          <p className="flex items-center gap-2 text-sm text-ash">
            <KeyCap className="text-paper">Ctrl L</KeyCap> or <KeyCap className="text-paper">/</KeyCap> jumps there from anywhere.
          </p>
        </div>
      }
    >
      {/* The equation: A + B = ? */}
      <section aria-label="Your fragments" className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <FragmentSlip letter="A" label={FRAGMENT_ALPHA.label} note="the key: how" tilt="-rotate-1" />
        <span className="text-center font-mono text-2xl text-ash" aria-hidden>
          +
        </span>
        <FragmentSlip letter="B" label={FRAGMENT_BETA.label} note="the lock: what" tilt="rotate-[0.8deg]" />
        <span className="text-center font-mono text-2xl text-ash" aria-hidden>
          =
        </span>
        <button
          onClick={focusAddress}
          className="group flex h-full min-h-24 flex-col items-center justify-center border border-dashed border-signal/80 p-4 text-center transition-colors hover:bg-signal/[0.06]"
        >
          <span className="font-mono text-2xl font-medium tracking-[0.3em] text-signal">???????</span>
          <span className="mt-1 flex items-center gap-1.5 text-xs text-ash group-hover:text-paper">
            <TerminalSquare className="size-3.5" aria-hidden /> type it in the address bar
          </span>
        </button>
      </section>

      <AnimatePresence>{lens && <CaesarLens />}</AnimatePresence>

      {/* The familiar "Leave site?" dialog, turned into a trap */}
      <div className="relative mt-6 border border-line bg-void/50 p-4 sm:p-6">
        <div className="mx-auto max-w-sm border border-line-strong bg-night p-5 shadow-[0_30px_70px_-25px_rgb(0_0_0/0.95)]">
          <div className="mb-1 flex items-center justify-between">
            <p className="display text-2xl">Leave site?</p>
            <button
              aria-label="Close dialog"
              onClick={leave}
              disabled={status !== 'playing'}
              className="grid size-11 place-items-center text-ash outline-offset-[-2px] hover:bg-paper/10 hover:text-paper"
            >
              <X className="size-4" />
            </button>
          </div>
          <p className="text-sm text-ash">Changes you made may not be saved. Also, you cannot leave.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => say('good. stay. forever is not that long.')} disabled={status !== 'playing'}>
              Stay
            </Button>
            <Button variant="paper" size="sm" onClick={leave} disabled={status !== 'playing'}>
              Leave
            </Button>
          </div>
        </div>
      </div>
    </LevelFrame>
  )
}

function FragmentSlip({ letter, label, note, tilt }: { letter: 'A' | 'B'; label: string; note: string; tilt: string }) {
  return (
    <div className={cn('paper-slip relative px-4 py-3 text-center', tilt)}>
      <span className="absolute -top-1.5 left-1/2 h-3 w-10 -translate-x-1/2 rotate-[-3deg] bg-paper/60" aria-hidden />
      <p className="label flex items-center justify-center gap-1.5 text-[11px] text-void/70">
        {letter === 'A' ? <Diamond className="size-3" strokeWidth={2.5} aria-hidden /> : <span className="inline-block size-3 rounded-full border-2 border-current" aria-hidden />}
        Fragment {letter}
      </p>
      <p className="mt-1 font-mono text-xl font-medium tracking-[0.14em]">{label}</p>
      <p className="mt-0.5 text-xs text-void/60">{note}</p>
    </div>
  )
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** The Caesar Lens browser extension: a shift decoder, switched on from the Extensions menu. */
function CaesarLens() {
  const [text, setText] = useState('')
  const [shift, setShift] = useState(0)
  const out = caesar(text.toUpperCase(), shift)
  const clamp = (n: number) => Math.max(-13, Math.min(13, n))

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      aria-labelledby="lens-title"
      className="mt-6 border border-signal/70 bg-night"
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <ScanText className="size-4 text-signal" aria-hidden />
        <h3 id="lens-title" className="label text-[12px]">
          Caesar Lens <span className="text-ash">/ extension</span>
        </h3>
      </div>
      <div className="space-y-5 p-4 sm:p-5">
        <div className="flex gap-2">
          <label htmlFor="lens-input" className="sr-only">
            Text to shift
          </label>
          <input
            id="lens-input"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^a-z]/gi, '').slice(0, 16))}
            placeholder="Encrypted text"
            className="h-12 min-w-0 flex-1 border border-line-strong bg-void px-3 font-mono uppercase tracking-[0.2em] outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-faint focus:border-paper"
          />
          <Button variant="outline" size="sm" className="h-12" onClick={() => setText(FRAGMENT_BETA.label)} aria-label="Paste fragment B">
            <ClipboardPaste aria-hidden /> <span className="hidden sm:inline">Paste B</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="label text-[11px] text-ash" id="shift-label">
            Shift
          </span>
          <div className="flex items-center gap-1" role="group" aria-labelledby="shift-label">
            <Button variant="outline" size="icon" onClick={() => setShift((s) => clamp(s - 1))} aria-label="Shift back one">
              <Minus />
            </Button>
            <output
              className={cn(
                'grid h-11 w-16 place-items-center border font-mono text-lg font-medium tabular-nums',
                shift < 0 ? 'border-lilac text-lilac' : shift > 0 ? 'border-flare text-flare' : 'border-line-strong text-ash',
              )}
              aria-live="polite"
              aria-label={`Shift ${shift < 0 ? 'back' : 'forward'} ${Math.abs(shift)}`}
            >
              {shift > 0 ? `+${shift}` : shift < 0 ? `◀${Math.abs(shift)}` : '0'}
            </output>
            <Button variant="outline" size="icon" onClick={() => setShift((s) => clamp(s + 1))} aria-label="Shift forward one">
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
            className="min-w-32 flex-1 accent-[var(--color-signal)]"
          />
        </div>

        {/* Alphabet strip: shows the mapping so the mechanic is easy to read */}
        <div className="overflow-x-auto scrollbar-thin" aria-hidden>
          <div className="grid w-max grid-cols-[repeat(26,1.65rem)] gap-px font-mono text-xs">
            {ALPHABET.split('').map((ch) => (
              <span key={ch} className="grid h-6 place-items-center bg-dusk text-ash">
                {ch}
              </span>
            ))}
            {ALPHABET.split('').map((ch) => (
              <span key={ch + 'o'} className="grid h-6 place-items-center bg-signal/10 text-signal">
                {caesar(ch, shift)}
              </span>
            ))}
          </div>
        </div>

        <div className="border border-line bg-void p-4">
          <p className="label mb-1 text-[11px] text-ash">Output</p>
          <p className="min-h-9 break-all font-mono text-2xl font-medium tracking-[0.3em] text-signal" aria-live="polite">
            {out || <span className="text-base font-normal tracking-normal text-faint">Nothing to read yet</span>}
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-ash">
          <TriangleAlert className="size-3.5" aria-hidden /> The lens only reads. Addresses still have to be typed.
        </p>
      </div>
    </motion.section>
  )
}
