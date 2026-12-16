import { create } from 'zustand'
import { FRAGMENT_ALPHA, FRAGMENT_BETA, LEVELS, TOTAL_MS, type LevelId } from './content'
import { canAct, checkCookies, checkExit, checkHistory, remainingMs, type CheckResult, type GameStatus } from './rules'
import { setMuted, sfx } from './sfx'

export type LogKind = 'clue' | 'hint' | 'wrong' | 'solve' | 'escape'
export type LogEntry = { remaining: number; text: string; kind: LogKind }
export type ClueId = 'downloads' | 'padlock' | 'cookie-details' | 'extension' | 'address'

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

/** LOOP's voice: the narrator that reacts to everything you do. */
export const LOOP_LINES = {
  idle: 'LOOP: Welcome back. You never really left.',
  start: 'LOOP: Five minutes? Sure. Nobody leaves in five minutes.',
  wrong: [
    'LOOP: Wrong. Stay a little longer.',
    'LOOP: That was adorable. Try again.',
    'LOOP: Every mistake is more time with me.',
    'LOOP: Mm-hm. Keep scrolling.',
  ],
  hint: 'LOOP: Asking for help? I will remember that.',
  solve1: 'LOOP: You rewound your history? That is… unusual.',
  solve2: 'LOOP: You turned off my trackers. I cannot see you now. I do not like it.',
  locked: 'LOOP: That tab is locked. Like you.',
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
      addLog(`Rewound the history (S·H·I·F·T) and recovered fragment α: ${FRAGMENT_ALPHA.label}`, 'solve')
      say(LOOP_LINES.solve1)
      advance(1)
      return result
    },

    submitCookies: (enabled) => {
      if (!guard() || get().solved[2] || !get().solved[1]) return null
      const result = checkCookies(enabled)
      if (!result.ok) return fail(2, result)
      set({ fragments: { ...get().fragments, beta: true } })
      addLog(`Rejected the 4 trackers and read the exit_token: ${FRAGMENT_BETA.label}`, 'solve')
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
        return { ok: false, message: 'Every address leads back to loop://home.' }
      }
      const result = checkExit(raw, s.fragments.alpha, s.fragments.beta)
      if (!result.ok) return fail(3, result)
      const remaining = remainingNow()
      addLog(`Decoded RIIOLQH with SHIFT ◀ 3 → OFFLINE and typed it into the address bar`, 'escape')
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
