# DEADLINK (working title: The Last Tab): game design & build plan

> **Update:** the game was rebranded to **DEADLINK** using the team's brand guide and intro film. The
> puzzles below did not change. The browser's voice is now short and cold, URLs use `deadlink://`, and
> fragments are called A and B. See PROCESS.md, change #4.
>
> **Update 2:** the three puzzles were redesigned to follow the brand guide's level plan (History →
> Bookmarks → Task Manager), with a new mechanic in each. Section 2 below is current. See PROCESS.md,
> change #5.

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

| # | Tab / URL | Mechanic: the browser acts out its trap | Clue | Optional hint | Reward |
|---|-----------|------------------------------------------|------|---------------|--------|
| 1 | **History** `deadlink://level-1/history` | **Observe**: a ghost cursor ("you, from before") replays the last session over the history list. Each exit it clicks "closes" the real tab, which snaps back open (the `+99 more tabs` counter climbs), and its URL shows in lilac in the address bar. Each visit leaves a tally mark. Play, step, scrub, or read the text transcript. Count the visits to Exit 1, 2 and 3 | Watching the replay to the end | "Only the three exits count, in order" | Fragment A: **4 2 3** |
| 2 | **Bookmarks** `deadlink://level-2/bookmarks` | **Sort**: 7 dead-link bookmarks each hide their saved time behind their own error: *Server error* (Retry fails once), *Upload failed* (hold to push past 99 %), *Not found* (an almost invisible 404), *Redirect* (counts down, lands back here), *Infinite loop* (the time scrolls; catch it), *Static* (clear the noise), *Expired* (renew it; it fades again). Sort them, oldest first | Getting past all 7 errors | "Put the oldest first. The first letters will mean something" | Fragment B: **SUNRISE** |
| 3 | **Task Manager** `deadlink://level-3/task-manager` | **Combine**: *Deadlink (1 of 1)* is not responding and eats more memory as the clock runs down. Ending a decoy process brings it back doubled (up to 3 copies; never counted as wrong). Type the 3-letter kill code | The sticky note: "Count the letters. Take them in the order the first fragment says." | "Fragment A is three positions. Fragment B is where you count" | **ESCAPE**: kill code **RUN**, then the browser shuts itself down |

**How both fragments open the exit:** letters 4, 2 and 3 of SUNRISE are **R U N**. Force Quit with
RUN and the browser takes itself apart: tabs close one by one, `+99 more tabs` runs down to 0, the
toolbar falls away, and the lime dot slips out through the gap in the mark.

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
