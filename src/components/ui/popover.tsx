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
          'z-50 w-[min(23rem,calc(100vw-1.5rem))] border border-line-strong bg-night p-4 text-sm text-paper shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)] outline-none',
          'data-[state=open]:animate-pop origin-(--radix-popover-content-transform-origin)',
          className,
        )}
        {...props}
      />
    </P.Portal>
  )
}
