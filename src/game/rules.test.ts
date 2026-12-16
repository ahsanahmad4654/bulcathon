import { describe, expect, it } from 'vitest'
import { COOKIES, HISTORY_SCRAMBLED, HISTORY_SOLUTION, TOTAL_MS } from './content'
import { caesar, canAct, checkCookies, checkExit, checkHistory, formatClock, getEnding, normaliseAddress, remainingMs } from './rules'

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

describe('level 1: history order', () => {
  it('starts scrambled with nothing accidentally solved', () => {
    expect(checkHistory(HISTORY_SCRAMBLED).ok).toBe(false)
  })
  it('accepts only the chronological order, which spells SHIFT', () => {
    const order = HISTORY_SOLUTION.map((e) => e.id)
    expect(checkHistory(order).ok).toBe(true)
    expect(HISTORY_SOLUTION.map((e) => e.title[0]).join('')).toBe('SHIFT')
  })
  it('reports how many pages are in the right place', () => {
    const r = checkHistory(['search', 'help', 'forum', 'inbox', 'trash'])
    expect(r.ok).toBe(false)
    expect(r.inPlace).toBe(3)
  })
})

describe('level 2: cookies', () => {
  const solution = Object.fromEntries(COOKIES.map((c) => [c.id, !c.tracker]))
  it('accepts trackers off + essentials on', () => {
    expect(checkCookies(solution).ok).toBe(true)
  })
  it('rejects the default (everything on) and counts the trackers left', () => {
    const r = checkCookies(Object.fromEntries(COOKIES.map((c) => [c.id, true])))
    expect(r.ok).toBe(false)
    expect(r.trackersOn).toHaveLength(4)
  })
  it('rejects turning off an essential cookie, even if trackers are off', () => {
    const r = checkCookies({ ...solution, sid: false })
    expect(r.ok).toBe(false)
    expect(r.essentialsOff).toEqual(['sid'])
  })
  it('the disguised tracker "theme" must also go', () => {
    const r = checkCookies({ ...solution, theme: true })
    expect(r.ok).toBe(false)
    expect(r.trackersOn).toEqual(['theme'])
  })
})

describe('level 3: the exit', () => {
  it('RIIOLQH shifted back 3 is OFFLINE', () => {
    expect(caesar('RIIOLQH', -3)).toBe('OFFLINE')
  })
  it('normalises what players type', () => {
    expect(normaliseAddress('  LOOP://Offline/ ')).toBe('offline')
    expect(normaliseAddress('https://www.offline')).toBe('offline')
  })
  it('requires both fragments', () => {
    expect(checkExit('offline', true, false).ok).toBe(false)
    expect(checkExit('offline', false, true).ok).toBe(false)
    expect(checkExit('offline', true, true).ok).toBe(true)
  })
  it('gives useful feedback for near misses', () => {
    expect(checkExit('riiolqh', true, true).message).toMatch(/still encrypted/)
    expect(checkExit('qwertyu', true, true).message).toMatch(/Check each letter/)
    expect(checkExit(caesar('riiolqh', 3), true, true).message).toMatch(/shifted forward/)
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
