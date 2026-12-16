import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Overlay({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className={cn('fixed inset-0 z-50 overflow-y-auto bg-void/75 backdrop-blur-md', className)}
    >
      <div className="flex min-h-full items-center justify-center p-3 sm:p-6">{children}</div>
    </motion.div>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.05 }}
      className={cn(
        'relative w-full max-w-3xl overflow-hidden rounded-3xl border border-line-strong bg-chrome/95 shadow-[0_40px_120px_-20px_rgb(0_0_0/0.9)]',
        className,
      )}
    >
      {children}
    </motion.div>
  )
}
