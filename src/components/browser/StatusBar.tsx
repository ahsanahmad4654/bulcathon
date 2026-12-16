import { useEffect, useState } from 'react'
import { TOTAL_CLUES } from '@/game/content'
import { useGame } from '@/game/store'

/** The old browser status bar, used as the browser's voice: Plex Mono, short and cold, typed out. */
export function StatusBar() {
  const loop = useGame((s) => s.loop)
  const clues = useGame((s) => s.clues)
  const found = Object.values(clues).filter(Boolean).length

  return (
    <div className="relative z-[2] flex h-8 shrink-0 items-center gap-3 border-t border-chrl bg-chrome/80 px-4 font-mono text-xs text-ash sm:px-[clamp(16px,3vw,44px)]">
      {/* The lime dot: you, still inside. */}
      <span className="size-2 shrink-0 rounded-full bg-signal" aria-hidden />
      <p className="min-w-0 flex-1 truncate" aria-live="polite">
        <span className="sr-only">{loop.text}</span>
        <Typewriter key={loop.id} text={loop.text} />
      </p>
      <span className="hidden shrink-0 text-faint sm:inline">
        clues found: {found} / {TOTAL_CLUES}
      </span>
    </div>
  )
}

function Typewriter({ text }: { text: string }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c + 1 >= text.length) window.clearInterval(id)
        return c + 1
      })
    }, 24)
    return () => window.clearInterval(id)
  }, [text])
  return (
    <span aria-hidden>
      {text.slice(0, count)}
      <span className="animate-blink text-paper">_</span>
    </span>
  )
}
