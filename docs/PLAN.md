# DEADLINK (working title: The Last Tab): game design & build plan

> **Update:** the game was rebranded to **DEADLINK** using the team's brand guide and intro film. The
> puzzles below did not change. The browser's voice is now short and cold, URLs use `deadlink://`, and
> fragments are called A and B. See PROCESS.md, change #4.

> BULCATHON 2026 · *Escape the Internet*

## 1. Story

You opened one tab too many. The browser **Loop Navigator** is now run by **LOOP**, a
recommendation algorithm that feeds on attention. Its last tab won't close: the close button,
Back, Home and every URL you type all lead back to `loop://home`.

LOOP talks to you through the browser's status bar. It mocks you and tries to keep you there:
"Just one more tab." You have **five minutes** to piece together the one address LOOP can't
redirect, and go **offline**.

The theme behind it: escaping the doomscroll. Every puzzle is built from a familiar part of a web
browser: the **history list**, **downloads**, the **cookie banner**, **site info (the padlock)**,
**extensions** and the **address bar**.

## 2. Levels

| # | Tab / URL | Mechanic | Hidden clue | Optional hint | Reward |
|---|-----------|----------|-------------|---------------|--------|
| 1 | **History** `loop://history` | **Arranging**: drag (or move with the keyboard) 5 corrupted history entries into the order they were visited, then press *Rewind* | `session_log.txt` in the **Downloads** tray lists a timestamp for each domain | "Your browser remembers what it downloaded. Something in the toolbar knows *when* you were where." | Fragment α: **SHIFT ◀ 3** (the ordered titles also spell **S·H·I·F·T**) |
| 2 | **Consent** `loop://consent` | **Logic / deduction**: an endless cookie banner with 7 toggles. Turn off exactly the trackers and keep the essential cookies on | The **padlock (site info)** lists the tracker *domains*. Each cookie's **details** show its real domain. One tracker is disguised as `theme` | "Names can lie. Compare where each cookie really comes from with what the padlock says." | Fragment β: the `exit_token` value **RIIOLQH** |
| 3 | **Exit** `loop://exit` | **Decoding**: use both fragments to decode the token and type the true address | The **Extensions** menu contains *Caesar Lens*, a shift decoder. The page says the way out "is an address only you can type" | "One fragment tells you *how*, the other tells you *what*. Addresses go in one place." | **ESCAPE**: type `offline` in the address bar |

**How both fragments open the exit:** RIIOLQH with each letter moved back 3 (SHIFT ◀ 3) gives
**OFFLINE**. Typing `offline` into the address bar disconnects the browser and you escape.

## 3. Game rules (state machine)

```
intro ──Start──▶ playing ──solve L3 in time──▶ escaped
                    │
                    └──clock hits 00:00──▶ timeout
escaped / timeout ──Restart──▶ intro (everything reset)
```

- **One clock.** `deadline = startTime + 300 000 ms`, set only when Start is pressed. The time
  left is always worked out as `deadline − now`, so a throttled timer can't make it drift.
- **The win guard.** Every puzzle action first calls `canAct()`, which needs `status === 'playing'`
  **and** `Date.now() < deadline`. If time is already up, the game switches to `timeout` and the
  answer is rejected. A late answer can never win.
- **Locks.** A tab is locked until the level before it is solved. Clicking a locked tab explains
  why.
- **Wrong answers.** They give specific feedback (for example "2 of 5 in place", "1 tracker still
  watching", "wrong direction") and count as a wrong attempt. Fragments already earned are never
  lost.
- **Restart.** A new run id re-mounts every level, resets the timer, clears fragments, clues and
  hints, and locks levels 2 and 3 again.

## 4. UI and accessibility rules

- A persistent HUD shows the **timer**, the **Level n / 3** stepper and both **fragment slots**.
- Colour is never the only signal: locks use 🔒 plus text, trackers use 👁 plus "TRACKER", and the
  timer shows the word "HURRY" under 60 s.
- **Keyboard:** Tab/Shift+Tab move focus; `Ctrl/⌘+L` or `/` focuses the address bar; `Alt+1/2/3`
  switch tabs; in the drag list, Space/Enter picks an entry up and the arrow keys move it, plus
  ↑/↓ buttons on each row.
- **Touch:** the drag list supports touch, hit targets are at least 40 px, and the layout adapts
  to mobile.
- Feedback is announced through `aria-live` regions, focus rings are visible, and
  `prefers-reduced-motion` is respected.

## 5. Endings reflect your actions

The escape screen replays **how you escaped** as a timeline, with the time of each discovery. Its
title depends on how you played:

- **Ghost in the Machine**: no hints and no wrong answers.
- **Clean Disconnect**: at most one hint.
- **Assisted Escape**: you leaned on hints, and LOOP "took notes".
- **Close Call**: less than 30 s left.

Timeout ending: the page spins forever and LOOP says "See? You never wanted to leave."

## 6. Milestones

| M | Scope | Done when |
|---|-------|-----------|
| **M1 Foundation** | Vite, React and TS, Tailwind v4 theme, UI building blocks (Radix), Zustand store, pure rules module, timer, browser shell (tabs, toolbar, address bar, HUD, status bar), intro, timeout and escape screens | You can start the run, the clock counts down, the timeout screen and restart work |
| **M2 Level 1** | Sortable history (dnd-kit, keyboard and touch), downloads tray clue, hint, feedback, fragment α | Level 1 can be solved and unlocks level 2 |
| **M3 Level 2** | Cookie banner, toggles, details, padlock site-info clue, dark-pattern buttons, fragment β | Level 2 can be solved and unlocks level 3 |
| **M4 Level 3** | Caesar Lens extension, address bar final answer with smart feedback, escape animation | Full run can be completed |
| **M5 Immersion** | Loop-back behaviour (close tab, back, home, new tab), LOOP status-bar lines, glitch effects, Web Audio sound effects, ending variants, mobile polish | It feels like a game |
| **M6 Quality** | Vitest tests for the rules, accessibility pass, README (setup, tools, credits), private solution key, deploy | Ready to submit |
