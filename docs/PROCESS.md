# Build process & evidence

How *The Last Tab* was built, including changes we made and tested, as the rules ask under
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

## Test results

```
✓ src/game/rules.test.ts  (14 tests)
✓ src/game/store.test.ts  (5 tests)
Test Files  2 passed · Tests  19 passed
```
