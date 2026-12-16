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

## Test results

```
✓ src/game/rules.test.ts  (14 tests)
✓ src/game/store.test.ts  (5 tests)
Test Files  2 passed · Tests  19 passed
```
