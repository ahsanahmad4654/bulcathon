# The Last Tab · *Escape the Internet*

> BULCATHON 2026 · Vibe Coding / Web Development

The last tab will not close. Every exit leads back to `loop://home`. **LOOP**, the recommendation
algorithm that runs this browser, wants you to stay forever. You have **five minutes** to break the
loop.

*The Last Tab* is a web escape room set inside a fictional browser. Every puzzle is built from a
familiar part of a browser: the **history list**, **Downloads**, the **cookie consent banner**,
the **padlock (site info)**, **extensions** and the **address bar**.

## How to play

1. Press **Start the clock**. The 05:00 countdown starts and keeps running across all three tabs.
2. Explore the browser. Clues hide in familiar places.
3. Solve each tab to unlock the next one. The first two each give you a **fragment**.
4. The last tab needs both fragments. Escape before **00:00**.

| | Mouse / touch | Keyboard |
|---|---|---|
| Use anything | tap / click | `Tab`, then `Enter` / `Space` |
| Reorder the history | drag the ⋮⋮ grip, or ↑ ↓ buttons | `Space` to pick up, `↑ ↓` to move, `Space` to drop |
| Address bar | tap it | `Ctrl/⌘ + L` or `/` |
| Switch tabs | tap a tab | `Alt + 1 / 2 / 3` |
| Full screen | opens on **Start**; toolbar ⤢ button re-enters it | `Esc` leaves it |

Each level has one optional **hint**. The escape screen replays *how you escaped*, and its title
changes with the hints you used, your wrong answers and the time you had left.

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
| Effects | canvas-confetti, sonner, lucide-react | Escape celebration, toasts, icons |
| Sound | Web Audio API (`src/game/sfx.ts`) | Every sound is made in code, with no audio files to license |
| Tests | Vitest | Rules for the clock, win guard, locks and restart |

## Project structure

```
src/
  game/
    content.ts     all puzzle data in one place (levels, clues, hints, fragments)
    rules.ts       pure game rules: clock, canAct guard, answer checks, endings
    store.ts       Zustand state machine: intro → playing → escaped | timeout
    sfx.ts         Web Audio synth
    hooks.ts       clock ticker, keyboard shortcuts
    *.test.ts      unit tests
  components/
    browser/       the fake browser: tabs, toolbar, address bar, HUD, status bar
    levels/        Level 1 History · Level 2 Consent · Level 3 Exit
    screens/       intro, timeout and escape screens
    ui/            Button, Popover, Switch, Tooltip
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

- Fonts: [Geist and Geist Mono](https://vercel.com/font) (SIL Open Font License), via
  Fontsource
- Icons: [Lucide](https://lucide.dev) (ISC License)
- Libraries: React, Vite, Tailwind CSS, Radix UI, Motion, dnd-kit, Zustand, sonner,
  canvas-confetti (all MIT)
- All story, puzzles, copy, sound effects and the logo are original and were made for this
  competition.
