/**
 * All puzzle data lives here so the private solution key and the game can never drift apart.
 */

export const TOTAL_MS = 5 * 60 * 1000

export type LevelId = 1 | 2 | 3

export type ClueId = 'downloads' | 'padlock' | 'cookie-details' | 'extension'

export const LEVELS: Record<LevelId, { title: string; url: string; mechanic: string; clues: ClueId[] }> = {
  1: { title: 'History', url: 'deadlink://level-1/history', mechanic: 'Arrange', clues: ['downloads'] },
  2: { title: 'Consent', url: 'deadlink://level-2/consent', mechanic: 'Deduce', clues: ['padlock', 'cookie-details'] },
  3: { title: 'Exit', url: 'deadlink://level-3/exit', mechanic: 'Decode', clues: ['extension'] },
}

/** Where every redirect ends up. */
export const HOME_URL = 'deadlink://home'

/* ───────────── Level 1 · History (arranging) ───────────── */

export type HistoryEntry = {
  id: string
  title: string
  domain: string
  time: string
  icon: 'search' | 'help' | 'inbox' | 'forum' | 'trash'
}

/** Correct (chronological) order. First letters spell S·H·I·F·T. */
export const HISTORY_SOLUTION: HistoryEntry[] = [
  { id: 'search', title: 'Search results', domain: 'search.loop', time: '09:03', icon: 'search' },
  { id: 'help', title: 'Help Center', domain: 'help.loop', time: '09:11', icon: 'help' },
  { id: 'inbox', title: 'Inbox (99+)', domain: 'mail.loop', time: '09:18', icon: 'inbox' },
  { id: 'forum', title: 'Forum: is anyone else stuck?', domain: 'forum.loop', time: '09:26', icon: 'forum' },
  { id: 'trash', title: 'Trash', domain: 'trash.loop', time: '09:34', icon: 'trash' },
]

/** The scrambled order the player starts with (never accidentally correct). */
export const HISTORY_SCRAMBLED = ['forum', 'trash', 'search', 'inbox', 'help']

/** session_log.txt: the hidden clue in the Downloads tray (deliberately unsorted). */
export const SESSION_LOG = ['09:26  forum.loop', '09:03  search.loop', '09:34  trash.loop', '09:11  help.loop', '09:18  mail.loop']

export const FRAGMENT_ALPHA = { label: 'SHIFT ◀ 3', caption: 'A key. But for what?' }

/* ───────────── Level 2 · Consent (deduction) ───────────── */

export type Cookie = {
  id: string
  name: string
  purpose: string
  domain: string
  expires: string
  tracker: boolean
}

export const COOKIES: Cookie[] = [
  { id: 'sid', name: 'sid', purpose: 'Keeps this tab alive', domain: 'loop.local', expires: 'Session', tracker: false },
  { id: 'scroll_mem', name: 'scroll_mem', purpose: 'Remembers your place', domain: 'scroll.loop', expires: 'Never', tracker: true },
  { id: 'lang', name: 'lang', purpose: 'Your language', domain: 'loop.local', expires: '1 year', tracker: false },
  { id: 'theme', name: 'theme', purpose: 'Dark mode preference', domain: 'pixel.loop', expires: 'Never', tracker: true },
  { id: 'stay', name: 'stay', purpose: 'Improves your experience', domain: 'stay.loop', expires: 'Never', tracker: true },
  { id: 'next_up', name: 'next_up', purpose: 'Queues something you might like', domain: 'autoplay.loop', expires: 'Never', tracker: true },
  { id: 'exit_token', name: 'exit_token', purpose: 'Unknown', domain: 'exit.loop', expires: 'On escape', tracker: false },
]

/** What the padlock (site info) reveals: the tracker domains. */
export const TRACKER_DOMAINS = ['autoplay.loop', 'pixel.loop', 'scroll.loop', 'stay.loop']

export const FRAGMENT_BETA = { label: 'RIIOLQH', caption: 'exit_token: encrypted' }

/* ───────────── Level 3 · Exit (decoding) ───────────── */

export const CIPHER_SHIFT = 3
export const EXIT_WORD = 'offline'

/* ───────────── Clue / hint copy ───────────── */

export const HINTS: Record<LevelId, string> = {
  1: 'Your browser remembers what it downloaded. Something in the toolbar knows when you were where.',
  2: 'Names can lie. Compare where each cookie really comes from with what the padlock says about this site.',
  3: 'One fragment tells you how. The other tells you what. And addresses only go in one place.',
}
