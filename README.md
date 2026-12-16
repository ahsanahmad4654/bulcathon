# DEADLINK · *Escape the Internet*

> BULCATHON 2026 · Vibe Coding / Web Development

*Every exit leads back here.* You opened a dead link, and its last tab will not close. Every exit
leads back to `deadlink://home`. You have **five minutes** to find two fragments and use them both
to cut the link.

*DEADLINK* is a web escape room set inside a fictional browser. Every puzzle is built from a
familiar part of a browser, and in each one the browser acts out its own trap:

1. **The History**: a ghost of *you, from before* replays your last session. It clicks every exit, and the
   tab snaps back open each time. Count the visits to each exit to get **Fragment A**.
2. **The Bookmarks**: seven dead links, and each one still acts out its error (a 500 that fails
   once, an upload stuck at 99 %, a 404 that is almost invisible, a redirect, an infinite loop,
   static, an expiry). Get past each one, sort them by saved time, and read **Fragment B**.
3. **The Task Manager**: end a process and it comes back doubled. Only a kill code, built from
   both fragments, ends the link. Then the browser shuts itself down, tab by tab.

The page opens with a short, muted intro film: a wide cut on desktop and a portrait cut on phones.
It plays full window, and `Esc`, `Space` or *Skip intro* skips it. Then the landing settles in: a
detective's desk under a lamp, in 3D layers that lean toward the pointer, with fog, a torch beam,
bats and cobwebs. **Replay intro** plays the film again.

Two themes: **Haunted** (grain, scanlines, static, bats, whispers and the full horror soundscape) and
**Midnight** (snow on, horror off, quieter sound). The theme pill is on the landing and in the
browser bar, and your choice is remembered.

## How to play

1. Press **Start the clock**. The 05:00 countdown starts and keeps running across all three tabs.
2. Explore each page. Every clue is on the page in front of you.
3. Solve each tab to unlock the next one. The first two each give you a **fragment**.
4. The last tab needs both fragments. Escape before **00:00**.

| | Mouse / touch | Keyboard |
|---|---|---|
| Use anything | tap / click | `Tab`, then `Enter` / `Space` |
| Check an answer | the lime button | `Enter` |
| Hint | the orange **Hint** button | `H` opens it, `Esc` closes it |
| Replay the history | Play, ◀ ▶ step buttons or the scrubber | `Tab` to the controls, `← →` on the scrubber |
| Reorder the bookmarks | drag the ⋮⋮ grip, or ↑ ↓ buttons | `Space` to pick up, `↑ ↓` to move, `Space` to drop |
| Type a code | tap a cell and type | type, `Backspace` goes back, paste fills every cell |
| Address bar | tap it | `Ctrl/⌘ + L` or `/` |
| Switch tabs | tap a tab | `Alt + 1 / 2 / 3` |
| Full screen | opens on **Start**; toolbar ⤢ button re-enters it | `Esc` leaves it |
| Restart after an ending | **Restart** | `R` |

Each level has one optional **hint**. A hint points; it never gives the answer. The escape screen
shows a paper case file of *how you got out*, and your ending changes with the hints you used, your
wrong answers and the time you had left.

## Brand and design

The UI follows the DEADLINK brand guide: *violet night, one sharp lime*.

- **Colour:** Void `#0C0714` ground, Violet `#7B4DFF` for glows only (never text), Paper `#EFEBF7`
  text, Ash `#A99FC4` quiet text, Signal lime `#C8F235` for the next action, Lilac `#B79CFF` for
  Fragment B, Flare `#FFA63D` for hints and low time, Alarm `#FF5C7A` for errors and time up, Clear
  `#4FE3B0` for correct and escaped. Colour never works alone: every state also has a symbol and a
  word (✓ Cleared, ◇ You are here, 🔒 Locked, ⚠ Low time, ✕ Time up).
- **Type:** Anton for loud lines (always caps), IBM Plex Sans for reading, IBM Plex Mono for the
  clock and the browser's voice.
- **Parts:** square corners, hairlines, one clear action per screen, controls 56 px tall (44 px at
  the least), focus ring 2 px paper, 4 px away.
- **Motion:** page change 200 ms fade rising 8 px; a new level slides in over 400 ms; a wrong answer
  shudders twice in 300 ms; one short glitch at 0:30 and 0:10. Fog drifts and the lamp dips on the
  Start page. Nothing flashes. Reduced motion skips the film and turns every move into an instant
  change.
- **Access:** screen readers hear the timer at 1:00, 0:30 and 0:00, and every answer's feedback.

## Run it locally

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # 19 unit tests for the game rules
npm run build     # static build in dist/
```

Requires Node 20 or newer. No backend, environment variables, login or payment.

## Deploy (public link)

The build is fully static, so any static host works:

- **Vercel**: import the repo. The framework is detected as *Vite*, the build command is
  `npm run build` and the output folder is `dist`.
- **Netlify**: build command `npm run build`, publish directory `dist`.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| App | React 19, TypeScript, Vite | Fast, fully client-side, static deploy |
| Styling | Tailwind CSS v4 | Consistent design tokens, responsive layout |
| Accessible UI | Radix primitives (`radix-ui`), shadcn-style components | Popover, Switch, Collapsible and Tooltip with keyboard support and screen-reader labels built in |
| Motion | Motion (`motion/react`) | Tab transitions, glitch effects, reveal and ending animations |
| Drag & drop | dnd-kit | Pointer, **touch and keyboard** sorting with screen-reader announcements |
| State | Zustand | One store for the whole game; Restart is one `reset` call |
| Type | Anton, IBM Plex Sans, IBM Plex Mono via Fontsource | Brand fonts, served locally (no font CDN) |
| Effects | sonner, lucide-react | Toasts, icons |
| Sound | Web Audio API (`src/game/sfx.ts`, `src/game/ambience.ts`) | Every sound, including the horror soundscape, is made in code, with no audio files to license |
| Tests | Vitest | Rules for the clock, win guard, locks and restart |

## Project structure

```
src/
  game/
    content.ts     all puzzle data in one place (levels, clues, hints, fragments)
    rules.ts       pure game rules: clock, canAct guard, answer checks, endings
    store.ts       Zustand state machine: intro → playing → escaped | timeout
    sfx.ts         Web Audio synth and master bus (mute)
    ambience.ts    horror soundscape: drone, wind, whispers, heartbeat that speeds up as time runs out
    useSoundscape.ts  drives the soundscape from game state
    hooks.ts       clock ticker, keyboard shortcuts
    *.test.ts      unit tests
  components/
    browser/       the fake browser: tabs, toolbar, address bar, HUD, status bar
    levels/        Level 1 History · Level 2 Bookmarks · Level 3 Task Manager · CodeField
    brand/         the DEADLINK mark, fog, lamp and whispers
    screens/       intro film + Start page, time-up panel, escape screen
    ui/            Button, Popover, Switch, Tooltip
public/media/      intro films (wide and portrait, H.264, muted), their first frames, and the landing image
docs/
  PLAN.md          game design + milestones
  PROCESS.md       how it was built, and the change we made and tested
```

## Key game rule: a late answer can never win

The timer doesn't count down. It stores a **deadline** (`start + 5:00`) and every frame shows
`deadline − now`. Every puzzle action first runs `canAct()` against the real clock **at the moment
of submission** (`src/game/rules.ts`). If the deadline has passed, the game switches to timeout and
the answer is rejected, even if the screen hasn't caught up yet. `src/game/store.test.ts` covers
this.

## Tools used

- **Claude Code** (an AI coding agent) for game design, implementation, tests and screenshot-based
  UI review
- VS Code, Node.js, npm, Git
- Microsoft Edge driven by Playwright, for automated play-throughs and screenshots on desktop and
  mobile

## Credits

- Fonts: [Anton](https://fonts.google.com/specimen/Anton), [IBM Plex Sans and IBM Plex
  Mono](https://github.com/IBM/plex) (all SIL Open Font License), via Fontsource
- Intro films, landing image, DEADLINK brand guide and the playable UI design: supplied by the team
  for this entry. The films were re-encoded for the web (muted H.264, about 0.6 MB each)
- Icons: [Lucide](https://lucide.dev) (ISC License)
- Libraries: React, Vite, Tailwind CSS, Radix UI, Motion, dnd-kit, Zustand, sonner (all MIT)
- All story, puzzles, copy and sound effects are original and were made for this competition.
