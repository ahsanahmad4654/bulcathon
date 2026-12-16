import { useEffect, useState } from 'react'
import { useGame } from '@/game/store'

/** Old-school browser status bar, used as LOOP's voice. Types each line out. */
export function StatusBar() {
  const loop = useGame((s) => s.loop)
  const clues = useGame((s) => s.clues)
  const found = Object.values(clues).filter(Boolean).length

  return (
    <div className="flex h-8 items-center gap-3 border-t border-line bg-abyss px-3 font-mono text-[11px] text-mute sm:text-xs">
      <span className="relative flex size-2 shrink-0" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-violet opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-violet" />
      </span>
      <p className="min-w-0 flex-1 truncate" aria-live="polite">
        <span className="sr-only">{loop.text}</span>
        <Typewriter key={loop.id} text={loop.text} />
      </p>
      <span className="hidden shrink-0 text-faint sm:inline">clues found: {found}</span>
    </div>
  )
}

function Typewriter({ text }: { text: string }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c + 2 >= text.length) window.clearInterval(id)
        return c + 2
      })
    }, 18)
    return () => window.clearInterval(id)
  }, [text])
  return (
    <span aria-hidden>
      {text.slice(0, count)}
      <span className="animate-blink">▍</span>
    </span>
  )
}
