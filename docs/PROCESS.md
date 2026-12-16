# Build process & evidence

How *DEADLINK* (first built under the working title *The Last Tab*) was built, including changes we made and tested, as the rules ask under
**"Show your process"**.

## Workflow

1. **Read the brief and the scoring.** UI/UX (25%) and functionality (25%) carry the most marks, so
   we chose a DOM-based stack (React with Radix primitives) over a canvas game engine. Real browser
   elements are the puzzle objects, and keyboard and screen-reader support come with them.
2. **Designed on paper first** ([`PLAN.md`](./PLAN.md)): the story, three different mechanics
   (arrange, deduce, decode), the clue and hint for each level, the state machine and the
   milestones.
3. **Built milestone by milestone** with an AI coding agent (Claude Code): foundation, then the
   three levels, immersion, and quality.
4. **Wrote the rules as pure functions** (`src/game/rules.ts`) so they could be unit-tested apart
   from the UI.
5. **Automated play-throughs.** A Playwright script drove Microsoft Edge through a full run on
   desktop (1440×900) and mobile (390×844, touch). It took screenshots at every step, checked for
   console errors, and covered a wrong answer, recovery, escape, restart and timeout.

## Change we made and tested #1: the glitch effect was wiping puzzle progress

**The problem.** LOOP "glitches" the page whenever you hit Back or Home, close a tab or give a wrong
answer. The first version replayed the CSS animation by changing the React `key` on the page
viewport:

```tsx
<div key={`glitch-${glitch}`} className={glitch > 0 ? 'animate-glitch' : ''}>
  {/* levels */}
</div>
```

Changing a `key` **remounts** everything inside it. Every glitch would have reset the player's
half-sorted history list and their cookie toggles. A wrong answer would then erase the player's
work, which breaks the brief's rule to "allow another attempt without losing earned [progress]".

**The fix.** The viewport now stays mounted, and the glitch is played on it directly with Motion's
`useAnimate` (`src/components/browser/BrowserWindow.tsx`):

```tsx
const [scope, animate] = useAnimate<HTMLDivElement>()
useEffect(() => {
  if (glitch === 0 || reduced) return
  animate(scope.current, { x: [0, -5, 6, -3, 2, 0], filter: [...] }, { duration: 0.42 })
}, [glitch])
```

**How it was tested.** In the automated run, a wrong "Save preferences" (which glitches the page)
is followed by toggling the 4 trackers and saving again. Level 2 is solved, so the toggles survived
the glitch.

## Change we made and tested #2: a late answer can never win

**The rule.** "Submitting an answer after time expires must never trigger a win."

**The risk.** The on-screen clock updates every 100–200 ms. A player could submit the right answer
in the gap between the deadline passing and the UI catching up.

**The fix.** Every action calls `guard()`, which checks `canAct(status, deadline, Date.now())` at the
moment of submission. If the deadline has passed, it switches the game to `timeout` and rejects the
answer.

**The test** (`src/game/store.test.ts`):

```ts
it('a correct answer submitted after 00:00 never wins', () => {
  // …solve levels 1 and 2…
  vi.setSystemTime(TOTAL_MS + 1) // the UI has not ticked yet
  expect(g().submitAddress('offline')).toBeNull()
  expect(g().status).toBe('timeout')
})
```

## Change we made and tested #3: visual fixes found in screenshots

- **"Fragment A recovered".** CSS `uppercase` turned the Greek letter α into the capital "Α", which
  looks like a Latin A. We wrapped the symbol in `normal-case`. Checked in the next screenshot run.
- **Level 3 layout.** The decorative "Leave site?" dialog pushed the actual puzzle below the fold.
  We moved the α + β = ??????? panel and the decoder above it.
- **Mobile address bar.** The placeholder "Type the true address…" was cut off at 390 px wide. We
  shortened it to "Type the way out…".

## Change we made and tested #4: the DEADLINK rebrand and the intro film

**The change.** We received a brand guide (DEADLINK: violet night, one sharp lime; Anton, IBM Plex
Sans and IBM Plex Mono; square corners; a strict colour, motion and voice system) and a 5-second
intro film. We rebuilt every screen to match it and kept all three puzzles exactly as they were.
The page now opens on the full-window film (muted so browsers allow autoplay; `Esc`, `Space` or
*Skip intro* skips it), then fades to a Start page built over a still from the same film. The level
header, fragment slips, clock states, level tracker, hint block, time-up panel and escape case file
follow the guide's component sheet. The browser's voice was rewritten to be short and cold and to
never mock the player.

**Bugs the screenshot runs caught, and the fixes:**

- **The page went blank on load.** The film's `onTimeUpdate` handler read `e.currentTarget` inside
  a deferred React state updater, where it is already `null`. We now read the value first, then set
  state.
- **The film's progress bar never filled.** Tailwind v4's `scale-x-0` sets the CSS `scale`
  property, which sits on top of the `transform: scaleX()` we animated. We removed the class and
  set the start value inline.
- **The burned-in caption was cut off.** On a 16:10 screen, `object-cover` cropped the film's left
  edge, where "You opened a dead link." sits. The film now anchors at 15% from the left and uses
  `object-contain` on portrait screens, so phones see the whole frame and its captions.
- **The severed-link animation was clipped.** The two halves of the mark move outside the SVG's
  viewBox. We added `overflow: visible`.
- **A whisper overlapped the title on phones.** We moved it up.

**How we tested it.** `tsc`, `oxlint` and all 19 unit tests pass, and the production build works.
A Playwright script drove Microsoft Edge through the whole flow at 1389×868 and at 390×844 with
touch: the intro film, the Start page, every level (with one wrong answer, the hint and each clue),
the escape case file, Restart, low time (00:54) and time-up (00:00, puzzle actions switched off, `R`
restarts). Both runs ended with no console errors.

## Change we made and tested #5: three new puzzles where the browser fights back

**The change.** The first three puzzles (sort the history, switch off cookies, decode a Caesar
cipher in the address bar) felt flat, and they did not match the brand guide's level plan. We
redesigned all three to follow the guide (History → Bookmarks → Task Manager, Fragment A = 4 2 3,
Fragment B = SUNRISE, kill code RUN). We also gave each level a mechanic where the browser acts
out its own trap:

- **History:** a ghost cursor replays your last session. It drives the real address bar and
  "closes" the real tab, which snaps back open each time.
- **Bookmarks:** each of the 7 dead links hides its saved time behind its own error, acted out:
  retry, hold, find, follow, catch, clear, renew.
- **Task Manager:** ending a decoy process brings it back doubled. The kill code ends the run with
  the browser shutting itself down, tab by tab.

The address bar is now only part of the trap. A new shared `CodeField` follows the guide's
answer-field design.

**Bugs the screenshot runs caught, and the fixes:**

- **Bookmark move buttons sat in the first column on wide screens.** The `row-start-1` class meant
  for phones still applied, and CSS grid placed those buttons first. We added `sm:row-start-auto`.
- **The status bar still said "clues found: x / 4"** after the clue count dropped to 3. The total
  now comes from `TOTAL_CLUES`, which is worked out from the level data.
- **"Saved at 09:24" wrapped onto two lines at 1280 px.** The chip no longer wraps, and its side
  note only shows on wide screens.
- **oxlint flagged state set inside effects.** The replay now works out "playing" from the step, and
  the tab countdown resets in the effect cleanup.

**How we tested it.** `tsc`, `oxlint` and all 19 unit tests pass, and the production build works.
The tests were rewritten for the new rules: 423, SUNRISE and RUN are accepted; the replay gives
exactly 4/2/3; the scrambled start is never correct; near-miss messages are specific; a late kill
code never wins; and the address bar never wins. A Playwright script then played the whole game at
1440×900, 1280×800 and 390×844 with touch, and once more with reduced motion. Each run included one
wrong answer per level and the hydra respawn, and went on through the shutdown and the escape
screen. All runs ended with no console errors.

## Change we made and tested #6: the playable UI design, two films and a horror soundscape

**The change.** The team made a playable HTML design for the whole game. We rebuilt the React UI to
match it, and kept every puzzle and rule as it was. What changed:

- **Films:** a wide cut for desktop and a portrait cut for phones. The film is picked by screen
  shape, and it switches if the phone is turned in the first moment.
- **Landing:** a 3D layered desk scene that leans toward the pointer, a torch beam, fog, bats,
  cobwebs, whispers, an extruded title that glitches, and a typed tagline. Pressing Start holds the
  landing for 0.9 s while the clock is already running, then the browser takes over.
- **Browser chrome:** traffic-light dots, rounded tabs, a pill address bar, round nav buttons and a
  bookmarks bar holding the seven saved errors. Shell actions answer with toasts.
- **HUD and track:** a big level number, fragment boxes, the clock, and a three-step track.
- **Endings:** a "How you got out" receipt and a "Where it stopped" table.
- **Haunted / Midnight theme:** the colour tokens swap, the horror layers hide, and the dust turns
  into snow.
- **Soundscape:** a horror soundscape generated in code (`ambience.ts`). It has a drone, wind,
  whispers, creaks, knocks and a music box. A heartbeat starts at 2:00 and speeds up, and a ringing
  tone joins in the last 30 s. At 0:00 the heartbeat flatlines. It reacts to wrong answers and
  unlocks, mute silences everything, and it fades out while the tab is hidden.

**Bugs the screenshot runs caught, and the fixes:**

- **After a restart, the whole app showed shifted up and left.** The 3D landing layers and the fog
  layer reach past the viewport, so focusing a control scrolled an `overflow: hidden` container.
  The page roots, the browser window and the escape screen now use `overflow: clip`, which cannot
  be scrolled from code.
- **On phones, answering a level scrolled the browser chrome off screen.** It was the same cause,
  with the same fix.
- **The three track labels ran into each other.** The track gap was widened.

**How we tested it.** `tsc`, `oxlint` and all 19 unit tests pass, and the production build works. A
Playwright script in Edge played the whole game at 1440×900 and at 390×844 with touch:

1. Film (it checks that the right cut loads), landing, and Start.
2. A wrong answer and a hint on level 1, then all three solves.
3. Shutdown, escape screen, restart, critical time, time-up, restart again.
4. Midnight theme on the landing and in the game.

Both runs ended with no console errors. A second script measured the master audio level in each
phase. It rose from 0.07 RMS on the landing to 0.17 at 0:20. It was exactly 0 when muted, settled
to 0.07 after time-up, and went back to lobby level after a restart.

## Test results

```
✓ src/game/rules.test.ts  (13 tests)
✓ src/game/store.test.ts  (6 tests)
Test Files  2 passed · Tests  19 passed
```
