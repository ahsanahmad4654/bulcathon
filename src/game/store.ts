import { create } from 'zustand'
import { FRAGMENT_ALPHA, FRAGMENT_BETA, HOME_URL, LEVELS, TOTAL_MS, type ClueId, type LevelId } from './content'
import { canAct, checkCookies, checkExit, checkHistory, remainingMs, type CheckResult, type GameStatus } from './rules'
import { setMuted, sfx } from './sfx'

export type LogKind = 'clue' | 'hint' | 'wrong' | 'solve' | 'escape'
export type LogEntry = { remaining: number; text: string; kind: LogKind }
export type { ClueId }

type Flags = Record<LevelId, boolean>
const noFlags = (): Flags => ({ 1: false, 2: false, 3: false })

type RunState = {
  status: GameStatus
  deadline: number | null
  endedRemaining: number | null
  activeTab: LevelId
  unlocked: LevelId
  solved: Flags
  fragments: { alpha: boolean; beta: boolean }
  clues: Partial<Record<ClueId, boolean>>
  hints: Flags
  wrong: Record<LevelId, number>
  log: LogEntry[]
  loop: { id: number; text: string }
  glitch: number
}

type Store = RunState & {
  runId: number
  muted: boolean
  /** The intro video plays once per visit; Restart goes straight to the Start page. */
  introSeen: boolean
  setIntroSeen: (seen: boolean) => void
  start: () => void
  restart: () => void
  tick: (now: number) => void
  setTab: (level: LevelId) => boolean
  revealClue: (id: ClueId, logText?: string) => void
  takeHint: (level: LevelId) => void
  submitHistory: (order: string[]) => CheckResult | null
  submitCookies: (enabled: Record<string, boolean>) => CheckResult | null
  submitAddress: (raw: string) => CheckResult | null
  say: (text: string) => void
  glitchNow: () => void
  toggleMute: () => void
}

/**
 * The browser's voice. Short and cold. The browser is the villain; the player is never mocked.
 * (Kept under the old LOOP_LINES name so the store API did not change.)
 */
export const LOOP_LINES = {
  idle: 'every exit leads back here.',
  start: 'five minutes. the clock is running.',
  wrong: ['nothing happens. your fragments are safe.', 'the tab stays open. try another way.', 'still here. nothing is lost.'],
  hint: 'a hint points. it never gives the answer.',
  solve1: 'fragment A is yours. level 2 is open.',
  solve2: 'fragment B is yours. nothing is watching now.',
  locked: 'that level is still locked.',
  timeout: "time's up. the tab stays open.",
}

const fresh = (): RunState => ({
  status: 'intro',
  deadline: null,
  endedRemaining: null,
  activeTab: 1,
  unlocked: 1,
  solved: noFlags(),
  fragments: { alpha: false, beta: false },
  clues: {},
  hints: noFlags(),
  wrong: { 1: 0, 2: 0, 3: 0 },
  log: [],
  loop: { id: 0, text: LOOP_LINES.idle },
  glitch: 0,
})

export const useGame = create<Store>((set, get) => {
  /** Validates against the real clock right now; flips to timeout if the deadline has passed. */
  const guard = (): boolean => {
    const s = get()
    const now = Date.now()
    if (canAct(s.status, s.deadline, now)) return true
    if (s.status === 'playing') get().tick(now)
    return false
  }

  const remainingNow = () => remainingMs(get().deadline, Date.now())

  const addLog = (text: string, kind: LogKind) =>
    set((s) => ({ log: [...s.log, { remaining: remainingNow(), text, kind }] }))

  const say = (text: string) => set((s) => ({ loop: { id: s.loop.id + 1, text } }))

  const fail = (level: LevelId, result: CheckResult) => {
    const n = get().wrong[level] + 1
    set((s) => ({ wrong: { ...s.wrong, [level]: n }, glitch: s.glitch + 1 }))
    addLog(`Wrong answer on level ${level}`, 'wrong')
    say(LOOP_LINES.wrong[(n - 1) % LOOP_LINES.wrong.length])
    sfx.error()
    return result
  }

  const advance = (level: LevelId) => {
    const next = (level + 1) as LevelId
    set((s) => ({
      solved: { ...s.solved, [level]: true },
      unlocked: next,
    }))
    sfx.unlock()
  }

  return {
    ...fresh(),
    runId: 0,
    muted: false,
    introSeen: false,
    setIntroSeen: (introSeen) => set({ introSeen }),

    start: () => {
      if (get().status !== 'intro') return
      set({ status: 'playing', deadline: Date.now() + TOTAL_MS })
      say(LOOP_LINES.start)
      sfx.start()
    },

    restart: () => set((s) => ({ ...fresh(), runId: s.runId + 1 })),

    tick: (now) => {
      const s = get()
      if (s.status === 'playing' && s.deadline !== null && now >= s.deadline) {
        set({ status: 'timeout', endedRemaining: 0 })
        say(LOOP_LINES.timeout)
        sfx.timeout()
      }
    },

    setTab: (level) => {
      const s = get()
      if (s.status !== 'playing') return false
      if (level > s.unlocked) {
        say(LOOP_LINES.locked)
        sfx.error()
        return false
      }
      if (level !== s.activeTab) sfx.click()
      set({ activeTab: level })
      return true
    },

    revealClue: (id, logText) => {
      if (!guard() || get().clues[id]) return
      set((s) => ({ clues: { ...s.clues, [id]: true } }))
      if (logText) addLog(logText, 'clue')
      sfx.clue()
    },

    takeHint: (level) => {
      if (!guard() || get().hints[level]) return
      set((s) => ({ hints: { ...s.hints, [level]: true } }))
      addLog(`Used the hint on level ${level} (${LEVELS[level].title})`, 'hint')
      say(LOOP_LINES.hint)
      sfx.open()
    },

    submitHistory: (order) => {
      if (!guard() || get().solved[1]) return null
      const result = checkHistory(order)
      if (!result.ok) return fail(1, result)
      set({ fragments: { ...get().fragments, alpha: true } })
      addLog(`Put the history back in order. The first letters spell SHIFT. Fragment A: ${FRAGMENT_ALPHA.label}`, 'solve')
      say(LOOP_LINES.solve1)
      advance(1)
      return result
    },

    submitCookies: (enabled) => {
      if (!guard() || get().solved[2] || !get().solved[1]) return null
      const result = checkCookies(enabled)
      if (!result.ok) return fail(2, result)
      set({ fragments: { ...get().fragments, beta: true } })
      addLog(`Switched off the 4 trackers and kept the essentials. The exit_token showed Fragment B: ${FRAGMENT_BETA.label}`, 'solve')
      say(LOOP_LINES.solve2)
      advance(2)
      return result
    },

    submitAddress: (raw) => {
      if (!guard()) return null
      const s = get()
      // Before level 3 the address bar is part of the trap: every address loops back.
      if (s.unlocked < 3 || s.activeTab !== 3) {
        set((st) => ({ glitch: st.glitch + 1 }))
        sfx.glitch()
        return { ok: false, message: `Every address leads back to ${HOME_URL}.` }
      }
      const result = checkExit(raw, s.fragments.alpha, s.fragments.beta)
      if (!result.ok) return fail(3, result)
      const remaining = remainingNow()
      addLog(`Shifted ${FRAGMENT_BETA.label} back 3 letters to OFFLINE and typed it into the address bar`, 'escape')
      set((st) => ({ status: 'escaped', endedRemaining: remaining, solved: { ...st.solved, 3: true } }))
      sfx.escape()
      return result
    },

    say,
    glitchNow: () => {
      set((s) => ({ glitch: s.glitch + 1 }))
      sfx.glitch()
    },
    toggleMute: () => {
      const muted = !get().muted
      setMuted(muted)
      set({ muted })
    },
  }
})
