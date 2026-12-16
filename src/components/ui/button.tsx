import { Slot } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Square corners, hairlines, one clear action per screen.
 * Controls are 56 px tall, 44 px at the least.
 */
const buttonVariants = cva(
  'label inline-flex select-none items-center justify-center gap-3 whitespace-nowrap rounded-none transition-all duration-200 disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        /** Lime: the one thing to do next. */
        primary:
          'glow-go bg-signal text-[13px] text-void disabled:bg-transparent disabled:text-faint disabled:border disabled:border-line-strong',
        /** Hairline paper outline. */
        outline: 'border border-paper/45 text-[12px] text-paper hover:border-paper hover:bg-paper/[0.08] disabled:text-faint disabled:border-line',
        /** Flare: hints only. */
        hint: 'border border-flare text-[12px] tracking-[0.16em] text-flare hover:bg-flare/[0.14] disabled:opacity-60',
        ghost: 'text-ash hover:text-paper hover:bg-paper/[0.05] disabled:opacity-50',
        /** Paper fill: used for dark-pattern bait inside the fake pages. */
        paper: 'bg-paper text-void hover:bg-white disabled:opacity-50',
      },
      size: {
        sm: 'h-11 px-4 text-xs',
        md: 'h-[52px] px-6',
        icon: 'size-11 tracking-normal',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export function Button({
  className,
  variant,
  size,
  asChild,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

/** The little key cap that sits inside a button, like the H on the hint button. */
export function KeyCap({ children, className }: { children: string; className?: string }) {
  return (
    <kbd
      aria-hidden
      className={cn('grid min-w-6 place-items-center border border-current px-1 py-0.5 font-mono text-[11px] font-semibold leading-none tracking-normal', className)}
    >
      {children}
    </kbd>
  )
}
