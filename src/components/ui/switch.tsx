import { Switch as S } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Square toggle. Its state is always also written as a word (ON / OFF) next to it. */
export function Switch({ className, ...props }: ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        'peer relative inline-flex h-7 w-12 shrink-0 items-center border border-line-strong bg-void transition-colors',
        'data-[state=checked]:border-paper/70 data-[state=checked]:bg-paper/10 disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <S.Thumb className="pointer-events-none block size-5 translate-x-[3px] bg-faint transition-transform data-[state=checked]:translate-x-[23px] data-[state=checked]:bg-paper" />
    </S.Root>
  )
}
