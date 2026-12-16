import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * The DEADLINK mark: a chain link cut in half. The lime dot is you, still inside.
 * `severed` pulls the halves apart and lets the dot out (used when you escape).
 */
export function LinkMark({ className, severed = false, dot = 'var(--color-signal)' }: { className?: string; severed?: boolean; dot?: string }) {
  const t = { duration: 0.9, ease: [0.65, 0, 0.35, 1] as const }
  return (
    <svg viewBox="0 0 64 44" className={cn('h-6 w-auto overflow-visible', className)} aria-hidden fill="none">
      <motion.path
        d="M28 5H19a15 15 0 0 0 0 30h9"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        animate={{ x: severed ? -7 : 0, rotate: severed ? -8 : 0 }}
        transition={t}
      />
      <motion.path
        d="M36 9h9a15 15 0 0 1 0 30h-9"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        animate={{ x: severed ? 7 : 0, rotate: severed ? 8 : 0 }}
        transition={t}
      />
      <motion.circle
        cx="32"
        cy="22"
        r="5.5"
        fill={dot}
        animate={severed ? { cy: [22, 22, 60], opacity: [1, 1, 0] } : { cy: 22, opacity: 1 }}
        transition={{ ...t, duration: 1.4, times: [0, 0.55, 1] }}
      />
    </svg>
  )
}

/** Mark + word, as used in every top bar. */
export function Wordmark({ className, label = 'Deadlink' }: { className?: string; label?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5 text-paper', className)}>
      <LinkMark className="h-[18px]" />
      <span className="label text-[0.75rem] tracking-[0.2em]">{label}</span>
    </span>
  )
}
