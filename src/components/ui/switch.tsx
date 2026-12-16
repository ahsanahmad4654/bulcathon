import { Switch as S } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Switch({ className, ...props }: ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        'peer relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-line-strong bg-raised transition-colors',
        'data-[state=checked]:border-mint/60 data-[state=checked]:bg-mint/25 disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <S.Thumb className="pointer-events-none flex size-5 translate-x-1 items-center justify-center rounded-full bg-faint text-[9px] font-bold text-void shadow transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-mint" />
    </S.Root>
  )
}
