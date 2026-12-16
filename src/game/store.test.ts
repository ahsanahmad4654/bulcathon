import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BOOKMARKS, TOTAL_MS } from './content'
import { useGame } from './store'

const order = BOOKMARKS.map((b) => b.id)
const g = () => useGame.getState()

describe('game store (full run rules)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
    g().restart()
  })
  afterEach(() => vi.useRealTimers())

  it('the clock only starts when Start is pressed', () => {
    expect(g().deadline).toBeNull()
    expect(g().submitVisits('423')).toBeNull() // can't act from the intro
    g().start()
    expect(g().deadline).toBe(TOTAL_MS)
  })

  it('locks levels in order and keeps fragments after a wrong answer', () => {
    g().start()
    expect(g().setTab(2)).toBe(false)
    expect(g().submitBookmarks(order)).toBeNull() // level 2 is still locked
    expect(g().submitVisits('423')?.ok).toBe(true)
    expect(g().fragments.a).toBe(true)
    expect(g().submitBookmarks([...order].reverse())?.ok).toBe(false)
    expect(g().fragments.a).toBe(true) // not lost
    expect(g().wrong[2]).toBe(1)
    expect(g().submitKillCode('RUN')).toBeNull() // level 3 is still locked
  })

  it('the address bar never wins: every address loops back', () => {
    g().start()
    expect(g().submitAddress('offline')?.ok).toBe(false)
    expect(g().status).toBe('playing')
  })

  it('escapes with the kill code and stops the clock', () => {
    g().start()
    g().submitVisits('423')
    g().submitBookmarks(order)
    g().setTab(3)
    vi.setSystemTime(100_000)
    expect(g().submitKillCode('run')?.ok).toBe(true)
    expect(g().status).toBe('escaped')
    expect(g().endedRemaining).toBe(TOTAL_MS - 100_000)
  })

  it('a correct answer submitted after 00:00 never wins', () => {
    g().start()
    g().submitVisits('423')
    g().submitBookmarks(order)
    g().setTab(3)
    vi.setSystemTime(TOTAL_MS + 1) // the UI has not ticked yet
    expect(g().submitKillCode('RUN')).toBeNull()
    expect(g().status).toBe('timeout')
  })

  it('restart resets the timer, fragments, clues, hints, ghost and locks', () => {
    g().start()
    g().revealClue('replay')
    g().takeHint(1)
    g().setGhostUrl('deadlink://exit/1')
    g().ghostClose()
    g().submitVisits('423')
    g().restart()
    const s = g()
    expect(s.status).toBe('intro')
    expect(s.deadline).toBeNull()
    expect(s.fragments).toEqual({ a: false, b: false })
    expect(s.ghost).toEqual({ url: null, closes: 0 })
    expect(s.clues).toEqual({})
    expect(s.hints).toEqual({ 1: false, 2: false, 3: false })
    expect(s.unlocked).toBe(1)
  })
})
