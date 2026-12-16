import { cn } from '@/lib/utils'

/**
 * Haunting: fog drifts, the lamp dips softly once in a while, whispers fade in and out.
 * Nothing jumps, nothing flashes. Reduced motion freezes all of it (see index.css).
 */
export function Fog({ className, strength = 1 }: { className?: string; strength?: number }) {
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden style={{ opacity: strength }}>
      <div className="animate-fog absolute -inset-[20%] bg-[radial-gradient(40%_35%_at_30%_60%,rgb(123_77_255/0.16),transparent_70%)]" />
      <div className="animate-fog-slow absolute -inset-[20%] bg-[radial-gradient(35%_30%_at_70%_35%,rgb(183_156_255/0.08),transparent_70%)]" />
    </div>
  )
}

/** A warm pool of light from the desk lamp at the top of the frame. */
export function Lamp({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-lamp pointer-events-none absolute inset-0 bg-[radial-gradient(38rem_26rem_at_72%_-6%,rgb(255_190_120/0.16),transparent_70%)]',
        className,
      )}
    />
  )
}

export function Whisper({ children, className, delay = 0 }: { children: string; className?: string; delay?: number }) {
  return (
    <p
      aria-hidden
      className={cn('animate-whisper pointer-events-none absolute font-mono text-sm tracking-wide text-lilac/85', className)}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </p>
  )
}
