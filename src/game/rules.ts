import { COOKIES, CIPHER_SHIFT, EXIT_WORD, FRAGMENT_BETA, HISTORY_SOLUTION, HOME_URL, TOTAL_MS } from './content'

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

/* ───────────── Caesar cipher ───────────── */

export function caesar(text: string, shift: number): string {
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97
    return String.fromCharCode(((((ch.charCodeAt(0) - base + shift) % 26) + 26) % 26) + base)
  })
}

/* ───────────── Level checks ───────────── */

export type CheckResult = { ok: boolean; message: string }

export function checkHistory(order: string[]): CheckResult & { inPlace: number } {
  const inPlace = order.filter((id, i) => HISTORY_SOLUTION[i]?.id === id).length
  if (inPlace === HISTORY_SOLUTION.length) {
    return { ok: true, inPlace, message: 'Session restored. Rewinding…' }
  }
  return {
    ok: false,
    inPlace,
    message: `${inPlace} of ${HISTORY_SOLUTION.length} pages are in the right place. Try another order.`,
  }
}

export function checkCookies(enabled: Record<string, boolean>): CheckResult & {
  trackersOn: string[]
  essentialsOff: string[]
} {
  const trackersOn = COOKIES.filter((c) => c.tracker && enabled[c.id]).map((c) => c.name)
  const essentialsOff = COOKIES.filter((c) => !c.tracker && !enabled[c.id]).map((c) => c.name)

  if (essentialsOff.length > 0) {
    return {
      ok: false,
      trackersOn,
      essentialsOff,
      message: `The tab crashed and reopened: ${essentialsOff.join(', ')} ${essentialsOff.length > 1 ? 'are' : 'is'} not tracking you, and the page needs ${essentialsOff.length > 1 ? 'them' : 'it'}.`,
    }
  }
  if (trackersOn.length > 0) {
    return {
      ok: false,
      trackersOn,
      essentialsOff,
      message: `${trackersOn.length} tracker${trackersOn.length > 1 ? 's are' : ' is'} still watching you.`,
    }
  }
  return { ok: true, trackersOn, essentialsOff, message: 'Preferences saved. Nothing is watching you now.' }
}

/** Normalise anything typed in the address bar: "DeadLink://Offline/ " → "offline". */
export function normaliseAddress(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[/\s]+$/g, '')
}

export function checkExit(raw: string, hasAlpha: boolean, hasBeta: boolean): CheckResult {
  const input = normaliseAddress(raw)
  if (!hasAlpha || !hasBeta) {
    return { ok: false, message: 'The exit is sealed. You need both fragments.' }
  }
  if (input === EXIT_WORD) {
    return { ok: true, message: 'Disconnecting…' }
  }
  const cipher = FRAGMENT_BETA.label.toLowerCase()
  if (input === cipher) {
    return { ok: false, message: 'That address is still encrypted. Another fragment holds the key.' }
  }
  if (input === caesar(cipher, CIPHER_SHIFT)) {
    return { ok: false, message: 'So close. You shifted forward. The key says go back.' }
  }
  if (input.length > 0 && input.length === cipher.length && /^[a-z]+$/.test(input)) {
    return { ok: false, message: `deadlink://${input} leads back to ${HOME_URL}. Check each letter with the key.` }
  }
  return { ok: false, message: `deadlink://${input || 'blank'} leads back to ${HOME_URL}.` }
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
