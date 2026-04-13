# Task 06 — Animation & Motion

## Status

`pending`

## Objective

Wire all Framer Motion animations into the existing static UI: spring-based arc movement, glow pulse on in-tune state, and full `prefers-reduced-motion` support. By the end of this task, all transitions feel smooth, physical, and responsive — without live audio (live wiring is Task 07).

## Background

From the PRD:
- Spring-style easing preferred for arc indicator
- In-tune glow/pulse animation plays when threshold first reached
- All transitions must respect `prefers-reduced-motion` (instant/minimal when set)
- Transitions must feel settled within 150–300 ms; never exceed 400 ms

From the tech spec:
- `useMotionValue` + `useSpring` for arc position (`stiffness: 300, damping: 30`)
- `motion.path` / `motion.g` on SVG elements
- `animate` prop on `NoteDisplay` triggers glow keyframe sequence when `inTune → true`
- `useReducedMotion()` from Framer Motion disables spring and keyframes
- `transform-box: fill-box` + `transform-origin: center` on animated `<g>` in `CentsArc` (already added in Task 05)
- **Only animate `transform` and `opacity`** — never `width`, `height`, `top`, `left`
- Arc must move via `strokeDashoffset` or SVG path transform, not geometric property changes
- All springs are interruptible — never gate new values with `setTimeout` or debounce
- Global CSS `@media (prefers-reduced-motion: reduce)` fallback already added in Task 01

## Scope

### In scope

- Convert `CentsArc` to use Framer Motion:
  - `useMotionValue(0)` for raw cents value
  - `useSpring(motionValue, { stiffness: 300, damping: 30 })` for the smoothed display value
  - Map spring value to `strokeDashoffset` via `useTransform`
  - `useReducedMotion()` guard — when true, bypass spring and use direct `motionValue.set(cents)`
- `NoteDisplay` glow pulse:
  - When `inTune` transitions from `false → true`, trigger a keyframe animation on the note text (e.g. `opacity: [1, 0.6, 1]` and/or `scale: [1, 1.05, 1]`)
  - Use Framer Motion `animate` prop with a key prop trick or `useEffect` watching `inTune`
  - Glow pulse completes in 200–300 ms
  - When `useReducedMotion()` is true, skip the pulse
- Arc color transition:
  - When `inTune`, transition arc fill color to `var(--color-in-tune)` (green)
  - Revert immediately when `inTune` becomes `false`
  - Use Framer Motion `animate` prop on the SVG stroke attribute or CSS variable

### Out of scope

- Live audio values driving the motion (Task 07 — for now test with hardcoded `cents` prop changes)
- Accessibility ARIA (Task 08)

## Deliverables

```
src/components/CentsArc.tsx      # Updated with Framer Motion spring
src/components/NoteDisplay.tsx   # Updated with glow pulse animation
```

## Tests

**Tool:** Vitest + `@testing-library/react`

### Reduced motion tests

- When `useReducedMotion()` returns `true` (mock the hook): the arc updates immediately without spring delay — verify the motion value is set directly
- When `useReducedMotion()` returns `false`: `useSpring` is used for arc position

### In-tune glow pulse tests

- When `inTune` prop changes from `false` to `true`: a Framer Motion animation is triggered on the note display element
- When `useReducedMotion()` is `true`: no animation variant is applied on in-tune transition

### Animation parameter tests

- Spring config: verify `stiffness === 300` and `damping === 30` are passed to `useSpring`
- Glow pulse duration: verify keyframe duration is within 200–300 ms range

### Visual tests (manual, in dev server)

- At `cents = 0`: arc indicator at center
- Change `cents` prop from `0 → 40`: arc animates smoothly rightward (spring feel)
- Change `cents` prop from `0 → -40`: arc animates smoothly leftward
- Toggle `inTune = true`: note name pulses green glow
- Toggle `prefers-reduced-motion` in browser DevTools: transitions become instant

**Pass criteria:** All Vitest tests pass; manual inspection confirms spring feel, glow pulse, and motion reduction behavior.

## Implementation Notes

- To test `useReducedMotion` in Vitest, mock `framer-motion`: `vi.mock('framer-motion', () => ({ ...actualModule, useReducedMotion: () => true }))`
- The `useMotionValue` for arc position will be updated directly inside the RAF loop in Task 07 (bypassing React state). In this task, update it via prop changes and `useEffect` for testing purposes
- The glow pulse is triggered via Framer Motion `variants` + `animate` prop. A clean pattern: give the wrapper a `key={inTune ? 'in-tune' : 'normal'}` so Framer Motion remounts the animation on transition. Alternatively, use `useEffect` watching `inTune` to call `controls.start('pulse')`
- Do not animate SVG `stroke` color directly via Framer Motion spring — use CSS variable transition or a simple opacity cross-fade between two overlapping arc elements (one accent, one in-tune color)
- Duration bounds to enforce:
  - Spring settle: 150–300 ms at rest (verify with `damping: 30, stiffness: 300`)
  - Glow pulse: 200–300 ms total keyframe duration
  - Maximum any single transition: 400 ms
