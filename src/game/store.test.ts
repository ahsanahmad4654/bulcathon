import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COOKIES, HISTORY_SOLUTION, TOTAL_MS } from './content'
import { useGame } from './store'

const order = HISTORY_SOLUTION.map((e) => e.id)
const cookies = Object.fromEntries(COOKIES.map((c) => [c.id, !c.tracker]))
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
    expect(g().submitHistory(order)).toBeNull() // can't act from the intro
    g().start()
    expect(g().deadline).toBe(TOTAL_MS)
  })

  it('locks levels in order and keeps fragments after a wrong answer', () => {
    g().start()
    expect(g().setTab(2)).toBe(false)
    expect(g().submitCookies(cookies)).toBeNull() // level 2 is still locked
    expect(g().submitHistory(order)?.ok).toBe(true)
    expect(g().fragments.alpha).toBe(true)
    expect(g().submitCookies({ ...cookies, stay: true })?.ok).toBe(false)
    expect(g().fragments.alpha).toBe(true) // not lost
    expect(g().wrong[2]).toBe(1)
  })

  it('escapes with both fragments and stops the clock', () => {
    g().start()
    g().submitHistory(order)
    g().submitCookies(cookies)
    g().setTab(3)
    vi.setSystemTime(100_000)
    expect(g().submitAddress('offline')?.ok).toBe(true)
    expect(g().status).toBe('escaped')
    expect(g().endedRemaining).toBe(TOTAL_MS - 100_000)
  })

  it('a correct answer submitted after 00:00 never wins', () => {
    g().start()
    g().submitHistory(order)
    g().submitCookies(cookies)
    g().setTab(3)
    vi.setSystemTime(TOTAL_MS + 1) // the UI has not ticked yet
    expect(g().submitAddress('offline')).toBeNull()
    expect(g().status).toBe('timeout')
  })

  it('restart resets the timer, fragments, clues, hints and locks', () => {
    g().start()
    g().revealClue('downloads')
    g().takeHint(1)
    g().submitHistory(order)
    g().restart()
    const s = g()
    expect(s.status).toBe('intro')
    expect(s.deadline).toBeNull()
    expect(s.fragments).toEqual({ alpha: false, beta: false })
    expect(s.clues).toEqual({})
    expect(s.hints).toEqual({ 1: false, 2: false, 3: false })
    expect(s.unlocked).toBe(1)
  })
})
