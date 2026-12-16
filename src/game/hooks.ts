import { useEffect, useState } from 'react'
import { remainingMs } from './rules'
import { sfx } from './sfx'
import { useGame } from './store'

/** Re-renders on an interval while the run is live, returning the real remaining time. */
export function useRemaining(): number {
  const deadline = useGame((s) => s.deadline)
  const status = useGame((s) => s.status)
  const endedRemaining = useGame((s) => s.endedRemaining)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (status !== 'playing') return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [status])

  if (status !== 'playing' && endedRemaining !== null) return endedRemaining
  return remainingMs(deadline, now)
}

/** Single authoritative ticker: flips the game to timeout at 00:00 and ticks in the last 10s. */
export function useGameClock() {
  const status = useGame((s) => s.status)
  useEffect(() => {
    if (status !== 'playing') return
    let lastSecond = -1
    const id = window.setInterval(() => {
      const { deadline, tick } = useGame.getState()
      const now = Date.now()
      tick(now)
      const sec = Math.ceil(remainingMs(deadline, now) / 1000)
      if (sec !== lastSecond && sec <= 10 && sec > 0) sfx.tick()
      // One glitch: a short flicker at 0:30 and 0:10, never repeating.
      if (lastSecond > 0 && sec !== lastSecond && (sec === 30 || sec === 10)) useGame.getState().glitchNow()
      lastSecond = sec
    }, 100)
    return () => window.clearInterval(id)
  }, [status])
}

/** Ctrl/⌘+L or "/" focuses the address bar; Alt+1/2/3 switches tabs. */
export function useShortcuts(focusAddress: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        focusAddress()
      } else if (e.key === '/' && !typing) {
        e.preventDefault()
        focusAddress()
      } else if (e.altKey && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault()
        useGame.getState().setTab(Number(e.key) as 1 | 2 | 3)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focusAddress])
}

const isTyping = (el: EventTarget | null) => {
  const t = el as HTMLElement | null
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
}

/**
 * Level keys, only for the level on screen: H opens the hint, Esc closes it,
 * Enter checks the answer (when focus is not already on a control).
 */
export function useLevelKeys(level: 1 | 2 | 3, handlers: { onHint: () => void; onCloseHint: () => void; onCheck?: () => void }) {
  const { onHint, onCloseHint, onCheck } = handlers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState()
      if (s.status !== 'playing' || s.activeTab !== level || e.ctrlKey || e.metaKey || e.altKey) return
      if (isTyping(e.target)) return
      const target = e.target as HTMLElement
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault()
        onHint()
      } else if (e.key === 'Escape') {
        onCloseHint()
      } else if (e.key === 'Enter' && onCheck && (target === document.body || target.tagName === 'MAIN')) {
        e.preventDefault()
        onCheck()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [level, onHint, onCloseHint, onCheck])
}
