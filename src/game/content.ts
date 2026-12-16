/**
 * All puzzle data lives here so the private solution key and the game can never drift apart.
 * The three levels follow the DEADLINK brand guide: History → Bookmarks → Task Manager.
 * Fragment A is three digits, Fragment B is a word, and the last step needs both.
 */

export const TOTAL_MS = 5 * 60 * 1000

export type LevelId = 1 | 2 | 3

export type ClueId = 'replay' | 'saved-times' | 'sticky-note'

export const LEVELS: Record<LevelId, { title: string; url: string; mechanic: string; clues: ClueId[] }> = {
  1: { title: 'History', url: 'deadlink://level-1/history', mechanic: 'Observe', clues: ['replay'] },
  2: { title: 'Bookmarks', url: 'deadlink://level-2/bookmarks', mechanic: 'Sort', clues: ['saved-times'] },
  3: { title: 'Task Manager', url: 'deadlink://level-3/task-manager', mechanic: 'Combine', clues: ['sticky-note'] },
}

export const TOTAL_CLUES = Object.values(LEVELS).reduce((n, l) => n + l.clues.length, 0)

/** Where every redirect ends up. */
export const HOME_URL = 'deadlink://home'

/** The endless tab counter in the tab strip. */
export const EXTRA_TABS = 99

/* ───────────── Level 1 · History (ghost replay) ───────────── */

export type HistoryPage = {
  id: string
  title: string
  url: string
  /** First time it appears in the replay. */
  time: string
  exit: boolean
}

export const HISTORY_PAGES: HistoryPage[] = [
  { id: 'exit1', title: 'Exit 1: close this tab', url: 'deadlink://exit/1', time: '09:00', exit: true },
  { id: 'cookies', title: 'Cookie banner', url: 'deadlink://cookies', time: '09:01', exit: false },
  { id: 'exit2', title: 'Exit 2: close this tab', url: 'deadlink://exit/2', time: '09:02', exit: true },
  { id: 'loading', title: 'Loading…', url: 'deadlink://loading', time: '09:05', exit: false },
  { id: 'exit3', title: 'Exit 3: close this tab', url: 'deadlink://exit/3', time: '09:06', exit: true },
  { id: 'notfound', title: '404: not found', url: 'deadlink://404', time: '09:11', exit: false },
]

/**
 * "You, from before": the last session, step by step.
 * Exit 1 is visited 4 times, Exit 2 twice and Exit 3 three times → Fragment A: 4 2 3.
 */
export const GHOST_REPLAY: { time: string; page: string }[] = [
  { time: '09:00', page: 'exit1' },
  { time: '09:01', page: 'cookies' },
  { time: '09:02', page: 'exit2' },
  { time: '09:03', page: 'exit1' },
  { time: '09:05', page: 'loading' },
  { time: '09:06', page: 'exit3' },
  { time: '09:08', page: 'exit1' },
  { time: '09:09', page: 'exit3' },
  { time: '09:11', page: 'notfound' },
  { time: '09:12', page: 'exit2' },
  { time: '09:14', page: 'cookies' },
  { time: '09:15', page: 'exit3' },
  { time: '09:17', page: 'exit1' },
]

export const FRAGMENT_A = { label: '4 2 3', value: '423', caption: 'Three numbers. Not a code. Positions.' }

/* ───────────── Level 2 · Bookmarks (every dead link acts out its error) ───────────── */

export type Quirk = 'redirect' | 'static' | 'expired' | 'notfound' | 'loop' | 'upload' | 'server'

export type Bookmark = { id: Quirk; title: string; savedAt: string }

/** Correct order: oldest save first. The first letters spell S·U·N·R·I·S·E. */
export const BOOKMARKS: Bookmark[] = [
  { id: 'server', title: 'Server error', savedAt: '09:20' },
  { id: 'upload', title: 'Upload failed', savedAt: '09:21' },
  { id: 'notfound', title: 'Not found', savedAt: '09:23' },
  { id: 'redirect', title: 'Redirect', savedAt: '09:24' },
  { id: 'loop', title: 'Infinite loop', savedAt: '09:25' },
  { id: 'static', title: 'Static', savedAt: '09:26' },
  { id: 'expired', title: 'Expired', savedAt: '09:27' },
]

/** The order the player starts with (never accidentally correct). */
export const BOOKMARKS_SCRAMBLED: Quirk[] = ['redirect', 'static', 'expired', 'notfound', 'loop', 'upload', 'server']

export const FRAGMENT_B = { label: 'SUNRISE', caption: 'A word. Count its letters.' }

/* ───────────── Level 3 · Task Manager (the processes fight back) ───────────── */

export type Process = { id: string; name: string }

/** Decoys: ending one only makes it come back, doubled. */
export const DECOY_PROCESSES: Process[] = [
  { id: 'cookies', name: 'Cookie banner' },
  { id: 'autoplay', name: 'Autoplay video' },
  { id: 'popup', name: 'Pop-up' },
]

/** A decoy never has more copies than this. */
export const MAX_COPIES = 3

/** Letters 4, 2 and 3 of SUNRISE. */
export const KILL_CODE = 'RUN'

export const STICKY_NOTE = 'Count the letters. Take them in the order the first fragment says.'

/* ───────────── Hint copy: a hint points. It never gives the answer. ───────────── */

export const HINTS: Record<LevelId, string> = {
  1: 'Play the replay to the end. Only the three exits count, and they go in order: Exit 1, then 2, then 3.',
  2: 'Every error hides when it was saved. Get past each one, then put the oldest first. The first letters will mean something.',
  3: 'Fragment A is not a number to type. It is three positions. Fragment B is where you count.',
}
