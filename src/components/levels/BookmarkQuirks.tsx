import { motion, useReducedMotion } from 'motion/react'
import { CornerDownLeft, Loader2, RefreshCw, RotateCw, ServerCrash, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Bookmark } from '@/game/content'
import { sfx } from '@/game/sfx'
import { cn } from '@/lib/utils'

/**
 * Every dead link acts out its own error. The saved time sits behind it.
 * Each one takes a few seconds, works with a click, a tap or the keyboard, and never flashes.
 */
export type QuirkProps = { bookmark: Bookmark; revealed: boolean; onReveal: () => void; disabled: boolean }

/** The saved time, once you are past the error: a slip of paper, like the guide's "Saved at 09:27". */
export function SavedChip({ time, note }: { time: string; note?: string }) {
  return (
    <motion.span
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="inline-flex items-center gap-2"
    >
      <span className="paper-slip whitespace-nowrap px-2.5 py-1 font-mono text-[13px] font-medium">Saved at {time}</span>
      {note && <span className="hidden text-xs text-ash min-[1400px]:inline">{note}</span>}
    </motion.span>
  )
}

const quirkBtn =
  'inline-flex min-h-11 items-center gap-2 border px-3 text-left text-sm transition-colors disabled:cursor-default disabled:opacity-50'

/* 500: retry fails once, then the server answers. */
export function ServerQuirk({ bookmark, revealed, onReveal, disabled }: QuirkProps) {
  const [tries, setTries] = useState(0)
  const [busy, setBusy] = useState(false)
  if (revealed) return <SavedChip time={bookmark.savedAt} note="the server answered" />
  const retry = () => {
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      if (tries >= 1) onReveal()
      else {
        sfx.error()
        setTries(1)
      }
    }, 600)
  }
  return (
    <button onClick={retry} disabled={disabled || busy} className={cn(quirkBtn, 'border-alarm/60 text-paper hover:border-alarm')}>
      {busy ? <Loader2 className="size-4 animate-spin text-ash" aria-hidden /> : <ServerCrash className="size-4 text-alarm" aria-hidden />}
      <span className="font-mono">{busy ? 'Retrying…' : tries === 0 ? '500 · Retry' : '502 · still down. Retry'}</span>
    </button>
  )
}

/* Upload stuck at 99%: hold it to push it through (or press Enter three times). */
export function UploadQuirk({ bookmark, revealed, onReveal, disabled }: QuirkProps) {
  const [progress, setProgress] = useState(0)
  const timer = useRef<number | null>(null)
  const stop = () => {
    if (timer.current) window.clearInterval(timer.current)
    timer.current = null
  }
  useEffect(() => stop, [])
  useEffect(() => {
    if (progress >= 100 && !revealed) {
      stop()
      onReveal()
    }
  }, [progress, revealed, onReveal])
  if (revealed) return <SavedChip time={bookmark.savedAt} note="upload finished" />

  const hold = () => {
    if (disabled || timer.current) return
    timer.current = window.setInterval(() => setProgress((p) => Math.min(100, p + 10)), 100)
  }
  const release = () => {
    stop()
    setProgress((p) => (p >= 100 ? p : 0))
  }

  return (
    <button
      onPointerDown={hold}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          if (!e.repeat) setProgress((p) => Math.min(100, p + 34))
        }
      }}
      disabled={disabled}
      aria-label={`Upload stuck at 99 percent. Press and hold to push it through, or press Enter three times. ${progress > 0 ? `${progress} percent pushed.` : ''}`}
      className={cn(quirkBtn, 'relative w-56 touch-none select-none overflow-hidden border-flare/60 text-paper hover:border-flare')}
    >
      <span className="absolute inset-y-0 left-0 bg-flare/20" style={{ width: `${progress}%` }} aria-hidden />
      <Upload className="relative size-4 text-flare" aria-hidden />
      <span className="relative font-mono">{progress > 0 ? `pushing… ${progress}%` : '99% · hold to push'}</span>
    </button>
  )
}

/* 404: there is nothing here. Almost. */
export function NotFoundQuirk({ bookmark, revealed, onReveal, disabled }: QuirkProps) {
  if (revealed) return <SavedChip time={bookmark.savedAt} note="something was there" />
  return (
    <button
      onClick={onReveal}
      disabled={disabled}
      aria-label="Not found: an empty space. Select it to look closer."
      className={cn(quirkBtn, 'w-40 justify-center border-dashed border-line-strong text-faint hover:border-paper/60 hover:text-ash')}
    >
      <span className="font-mono text-xs tracking-[0.3em] opacity-60">404</span>
    </button>
  )
}

/* Redirect: it counts down, sends you away, and lands right back here. */
export function RedirectQuirk({ bookmark, revealed, onReveal, disabled }: QuirkProps) {
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => {
    if (count === null) return
    if (count === 0) {
      onReveal()
      return
    }
    const id = window.setTimeout(() => setCount(count - 1), 450)
    return () => window.clearTimeout(id)
  }, [count, onReveal])
  if (revealed) return <SavedChip time={bookmark.savedAt} note="↪ redirected back here" />
  return (
    <button
      onClick={() => setCount(3)}
      disabled={disabled || count !== null}
      className={cn(quirkBtn, 'border-line-strong text-paper hover:border-paper')}
    >
      <CornerDownLeft className="size-4 -scale-x-100 text-ash" aria-hidden />
      <span className="font-mono" aria-live="polite">
        {count === null ? '301 · follow it' : `redirecting in ${count}…`}
      </span>
    </button>
  )
}

/* Infinite loop: the time goes round and round. Catch it. */
export function LoopQuirk({ bookmark, revealed, onReveal, disabled }: QuirkProps) {
  const reduced = useReducedMotion()
  if (revealed) return <SavedChip time={bookmark.savedAt} note="caught it" />
  const strip = `↻ loading · ↻ loading · ${bookmark.savedAt} · ↻ loading · `
  return (
    <button
      onClick={onReveal}
      disabled={disabled}
      aria-label="Infinite loop: the saved time keeps scrolling past. Select to catch it."
      className={cn(quirkBtn, 'group w-56 overflow-hidden border-lilac/60 text-paper hover:border-lilac')}
    >
      <RotateCw className="size-4 shrink-0 text-lilac" aria-hidden />
      {reduced ? (
        <span className="font-mono">↻ loading… catch it</span>
      ) : (
        <span className="relative min-w-0 flex-1 overflow-hidden" aria-hidden>
          <span className="inline-block animate-marquee whitespace-nowrap font-mono group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused]">
            {strip}
            {strip}
          </span>
        </span>
      )}
    </button>
  )
}

/* Static: a page that never changes, buried in noise. Clear it. */
export function StaticQuirk({ bookmark, revealed, onReveal, disabled }: QuirkProps) {
  if (revealed) return <SavedChip time={bookmark.savedAt} note="the static cleared" />
  return (
    <button
      onClick={onReveal}
      disabled={disabled}
      aria-label="Static: noise covers the saved time. Select to clear it."
      className={cn(quirkBtn, 'group relative w-40 justify-center overflow-hidden border-line-strong text-paper hover:border-paper')}
    >
      <span className="font-mono opacity-40">{bookmark.savedAt}</span>
      <span className="tv-static absolute inset-0 transition-opacity duration-300 group-hover:opacity-70" aria-hidden />
      <span className="label absolute bottom-0.5 right-1.5 text-[9px] text-ash" aria-hidden>
        clear
      </span>
    </button>
  )
}

/* Expired: you can renew it, but it does not stay. */
export function ExpiredQuirk({ bookmark, revealed, onReveal, disabled }: QuirkProps) {
  const [fresh, setFresh] = useState(false)
  useEffect(() => {
    if (!fresh) return
    const id = window.setTimeout(() => setFresh(false), 4000)
    return () => window.clearTimeout(id)
  }, [fresh])
  if (fresh) return <SavedChip time={bookmark.savedAt} note="expires again in 4 s" />
  return (
    <button
      onClick={() => {
        setFresh(true)
        if (!revealed) onReveal()
      }}
      disabled={disabled}
      className={cn(quirkBtn, 'border-line-strong text-ash hover:border-paper hover:text-paper')}
    >
      <RefreshCw className="size-4" aria-hidden />
      <span className="font-mono">{revealed ? 'expired again · renew' : 'expired · renew'}</span>
    </button>
  )
}
