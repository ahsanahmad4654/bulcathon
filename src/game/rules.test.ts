import { describe, expect, it } from 'vitest'
import { BOOKMARKS, BOOKMARKS_SCRAMBLED, FRAGMENT_A, FRAGMENT_B, GHOST_REPLAY, HISTORY_PAGES, KILL_CODE, TOTAL_MS } from './content'
import { canAct, checkBookmarks, checkKillCode, checkVisits, formatClock, getEnding, remainingMs, visitsUpTo } from './rules'

describe('clock', () => {
  it('shows 05:00 before the run starts and counts down from the deadline', () => {
    expect(formatClock(remainingMs(null, 0))).toBe('05:00')
    const deadline = 1_000_000 + TOTAL_MS
    expect(formatClock(remainingMs(deadline, 1_000_000 + 61_000))).toBe('03:59')
    expect(remainingMs(deadline, deadline + 5_000)).toBe(0)
  })
})

describe('canAct: late submissions can never win', () => {
  const deadline = 10_000
  it('allows actions only while playing and before the deadline', () => {
    expect(canAct('playing', deadline, 9_999)).toBe(true)
    expect(canAct('playing', deadline, 10_000)).toBe(false)
    expect(canAct('playing', deadline, 99_999)).toBe(false)
    expect(canAct('timeout', deadline, 5_000)).toBe(false)
    expect(canAct('intro', null, 0)).toBe(false)
    expect(canAct('escaped', deadline, 5_000)).toBe(false)
  })
})

describe('level 1: the ghost replay', () => {
  it('visits Exit 1 four times, Exit 2 twice and Exit 3 three times', () => {
    expect(['exit1', 'exit2', 'exit3'].map((p) => visitsUpTo(p)).join('')).toBe('423')
  })
  it('every replay step points at a page in the history', () => {
    const ids = HISTORY_PAGES.map((p) => p.id)
    expect(GHOST_REPLAY.every((s) => ids.includes(s.page))).toBe(true)
  })
  it('counts only the steps played so far', () => {
    expect(visitsUpTo('exit1', 0)).toBe(0)
    expect(visitsUpTo('exit1', 4)).toBe(2)
  })
  it('accepts 423 and explains near misses', () => {
    expect(checkVisits('423').ok).toBe(true)
    expect(checkVisits('4 2 3').ok).toBe(true)
    expect(checkVisits('324').message).toMatch(/wrong order/)
    expect(checkVisits('422').message).toMatch(/Only the exits count/)
    expect(checkVisits('42').ok).toBe(false)
  })
})

describe('level 2: bookmarks', () => {
  it('starts scrambled with nothing accidentally solved', () => {
    expect(checkBookmarks(BOOKMARKS_SCRAMBLED).ok).toBe(false)
  })
  it('accepts only the saved-time order, which spells SUNRISE', () => {
    expect(checkBookmarks(BOOKMARKS.map((b) => b.id)).ok).toBe(true)
    expect(BOOKMARKS.map((b) => b.title[0]).join('')).toBe(FRAGMENT_B.label)
    const times = BOOKMARKS.map((b) => b.savedAt)
    expect([...times].sort()).toEqual(times)
  })
  it('reports how many are in the right place', () => {
    const order = BOOKMARKS.map((b) => b.id)
    ;[order[0], order[1]] = [order[1], order[0]]
    expect(checkBookmarks(order).inPlace).toBe(5)
  })
})

describe('level 3: the kill code', () => {
  it('letters 4, 2 and 3 of SUNRISE spell RUN', () => {
    const word = FRAGMENT_B.label
    expect([...FRAGMENT_A.value].map((d) => word[Number(d) - 1]).join('')).toBe(KILL_CODE)
  })
  it('requires both fragments', () => {
    expect(checkKillCode('run', true, false).ok).toBe(false)
    expect(checkKillCode('run', false, true).ok).toBe(false)
    expect(checkKillCode('run', true, true).ok).toBe(true)
  })
  it('gives useful feedback for near misses', () => {
    expect(checkKillCode('urn', true, true).message).toMatch(/wrong order/)
    expect(checkKillCode('sun', true, true).message).toMatch(/first three letters/)
    expect(checkKillCode('inr', true, true).message).toMatch(/Count from 1/)
    expect(checkKillCode('xyz', true, true).message).toMatch(/order Fragment A says/)
  })
})

describe('endings reflect how you played', () => {
  it('picks the right ending', () => {
    expect(getEnding({ hints: 0, wrong: 0, remaining: 120_000 }).title).toBe('Ghost in the Machine')
    expect(getEnding({ hints: 1, wrong: 3, remaining: 120_000 }).title).toBe('Clean Disconnect')
    expect(getEnding({ hints: 3, wrong: 0, remaining: 120_000 }).title).toBe('Assisted Escape')
    expect(getEnding({ hints: 0, wrong: 0, remaining: 12_000 }).title).toBe('Close Call')
  })
})
