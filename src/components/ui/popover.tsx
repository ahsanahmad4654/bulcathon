import { Popover as P } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Popover = P.Root
export const PopoverTrigger = P.Trigger
export const PopoverClose = P.Close

export function PopoverContent({ className, align = 'end', sideOffset = 8, ...props }: ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn(
          'glass z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-line-strong p-4 text-sm text-ink shadow-2xl shadow-black/60 outline-none',
          'data-[state=open]:animate-pop origin-(--radix-popover-content-transform-origin)',
          className,
        )}
        {...props}
      />
    </P.Portal>
  )
}
