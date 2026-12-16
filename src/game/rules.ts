import { BOOKMARKS, FRAGMENT_A, FRAGMENT_B, GHOST_REPLAY, KILL_CODE, TOTAL_MS } from './content'

export type GameStatus = 'intro' | 'playing' | 'escaped' | 'timeout'

/* ───────────── Clock ───────────── */

export function remainingMs(deadline: number | null, now: number): number {
  if (deadline === null) return TOTAL_MS
  return Math.max(0, deadline - now)
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/**
 * THE core guard. Any puzzle action is only allowed while playing AND before the deadline.
 * Checked against the real clock at the moment of submission, so a late submit can never win,
 * even if the UI has not re-rendered yet.
 */
export function canAct(status: GameStatus, deadline: number | null, now: number): boolean {
  return status === 'playing' && deadline !== null && now < deadline
}

/* ───────────── Level checks ───────────── */

export type CheckResult = { ok: boolean; message: string }

const sameLetters = (a: string, b: string) => a.length === b.length && [...a].sort().join('') === [...b].sort().join('')

/** How many times the ghost visited a page in the first `steps` steps of the replay. */
export function visitsUpTo(page: string, steps: number = GHOST_REPLAY.length): number {
  return GHOST_REPLAY.slice(0, steps).filter((s) => s.page === page).length
}

/** Level 1: the visit count of Exit 1, Exit 2 and Exit 3, in that order. */
export function checkVisits(raw: string): CheckResult {
  const input = raw.replace(/\D/g, '')
  if (input.length !== 3) return { ok: false, message: 'Three digits. One for each exit.' }
  if (input === FRAGMENT_A.value) return { ok: true, message: 'Fragment A is yours.' }
  if (sameLetters(input, FRAGMENT_A.value)) {
    return { ok: false, message: 'Those are the right counts in the wrong order. Exit 1 comes first.' }
  }
  return { ok: false, message: 'Count again. Only the exits count, not the other pages.' }
}

/** Level 2: the bookmarks, oldest save first. */
export function checkBookmarks(order: string[]): CheckResult & { inPlace: number } {
  const inPlace = order.filter((id, i) => BOOKMARKS[i]?.id === id).length
  if (inPlace === BOOKMARKS.length) return { ok: true, inPlace, message: 'Fragment B is yours.' }
  return {
    ok: false,
    inPlace,
    message: `${inPlace} of ${BOOKMARKS.length} are in the right place. Try another order.`,
  }
}

/** Level 3: letters of Fragment B, picked in the order Fragment A says. */
export function checkKillCode(raw: string, hasA: boolean, hasB: boolean): CheckResult {
  const input = raw.replace(/[^a-z]/gi, '').toUpperCase()
  if (!hasA || !hasB) return { ok: false, message: 'The process ignores it. You need both fragments.' }
  if (input.length !== 3) return { ok: false, message: 'Three letters.' }
  if (input === KILL_CODE) return { ok: true, message: 'Process ended.' }
  if (sameLetters(input, KILL_CODE)) {
    return { ok: false, message: 'Right letters, wrong order. The first fragment sets the order.' }
  }
  const word = FRAGMENT_B.label
  if (input === word.slice(0, 3)) {
    return { ok: false, message: 'Those are the first three letters. The first fragment says which ones.' }
  }
  const zeroBased = [...FRAGMENT_A.value].map((d) => word[Number(d)] ?? '').join('')
  if (input === zeroBased) {
    return { ok: false, message: 'Count from 1. The first letter of the word is letter 1.' }
  }
  return { ok: false, message: 'The process ignores it. Take letters from Fragment B, in the order Fragment A says.' }
}

/* ───────────── Endings: reflect how the player played ───────────── */

export type Ending = { title: string; line: string; tone: 'clear' | 'lilac' | 'flare' | 'alarm' }

export function getEnding({ hints, wrong, remaining }: { hints: number; wrong: number; remaining: number }): Ending {
  if (remaining < 30_000) {
    return { title: 'Close Call', line: 'You slipped out with seconds left. The tab is still reaching for the door.', tone: 'alarm' }
  }
  if (hints === 0 && wrong === 0) {
    return { title: 'Ghost in the Machine', line: 'No hints. No mistakes. The link never saw you leave.', tone: 'clear' }
  }
  if (hints <= 1) {
    return { title: 'Clean Disconnect', line: 'You read the browser better than it read you.', tone: 'lilac' }
  }
  return { title: 'Assisted Escape', line: 'You used the hints. That is what they are for. You are out.', tone: 'flare' }
}
