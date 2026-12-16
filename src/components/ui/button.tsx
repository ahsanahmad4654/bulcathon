import { Slot } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-mint text-void shadow-[0_0_0_1px_rgb(94_234_212/0.4),0_8px_30px_-6px_rgb(94_234_212/0.55)] hover:bg-[#7ff3e0] hover:shadow-[0_0_0_1px_rgb(94_234_212/0.6),0_10px_40px_-6px_rgb(94_234_212/0.7)]',
        violet:
          'bg-violet text-void shadow-[0_8px_30px_-8px_rgb(167_139_250/0.7)] hover:bg-[#bba5fc]',
        secondary: 'border border-line-strong bg-raised text-ink hover:border-faint hover:bg-[#232a40]',
        ghost: 'text-mute hover:bg-raised hover:text-ink',
        danger: 'border border-rose/40 bg-rose/10 text-rose hover:bg-rose/20',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-5 text-sm',
        lg: 'h-14 px-8 text-base',
        icon: 'size-10',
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
