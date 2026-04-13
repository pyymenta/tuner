# Task 07 — Live Audio Integration

## Status

`pending`

## Objective

Connect `usePitchDetector` (Task 03) to the UI components (Tasks 04–06) so the tuner operates end-to-end with a real microphone. This task also enforces the re-render performance architecture: threshold-gated state, motion value bypass for the arc, `React.memo`, and `startTransition`.

## Background

From the tech spec re-render architecture (vercel-react-best-practices):
- The RAF loop fires at ~60 fps; naive `setState` every frame = 60 re-renders/sec = jank on mobile
- **Ref for raw audio data:** `Float32Array` buffer and raw `pitchy` output live in `useRef`; React never sees them
- **Threshold-gated state updates:** `setState` called only when note name changes, OR cents changes by >1 cent
- **Motion value bypass:** `arcMotionValue.set(newCents)` called directly inside the RAF loop — bypasses React's render cycle for the animation path
- **`React.memo` on all leaf components** — already applied in Task 04
- **`startTransition` for display updates** — wraps `setResult(...)` calls
- **Functional `setState` for mic state machine** — already implemented in Task 03
- `data-mic-state` attribute on root container reflects current `micState`

## Scope

### In scope

- Update `App.tsx` to call `usePitchDetector()` and pass result/state to child components
- Pass `arcMotionValue` (a Framer Motion `MotionValue`) from `App` down to `CentsArc` so the RAF loop can update it directly
- Verify threshold-gated re-renders are working (note: not a formal test, but observable via React DevTools profiler)
- Confirm `data-mic-state` on root div reflects live mic state changes
- Manual end-to-end test: microphone → pitch detected → note + frequency displayed → arc moves

### Out of scope

- Any new components or animation logic
- Accessibility ARIA (Task 08)
- Playwright E2E (Task 09)

## Deliverables

```
src/App.tsx                      # Updated: usePitchDetector wired, data-mic-state attribute
src/hooks/usePitchDetector.ts    # Updated: accept motionValue ref for arc bypass; threshold gate
src/components/CentsArc.tsx      # Updated: accept MotionValue prop instead of plain cents number
src/components/TunerDisplay.tsx  # Updated: pass MotionValue to CentsArc
```

## Interface Changes

```typescript
// CentsArc now accepts a MotionValue instead of a plain number
import { MotionValue } from 'framer-motion';

interface CentsArcProps {
  centsMotionValue: MotionValue<number>;  // updated directly in RAF loop
  inTune: boolean;                        // for color transition
}

// usePitchDetector now accepts an optional motionValue to update in RAF loop
export function usePitchDetector(
  arcMotionValue?: MotionValue<number>
): UsePitchDetectorReturn;
```

## Tests

**Tool:** Vitest (existing tests must still pass after refactor)

### Regression tests

- All existing `usePitchDetector` state machine tests (Task 03) must still pass
- All existing component render tests (Task 04) must still pass — update props as needed for the `MotionValue` interface change
- `CentsArc` arc geometry tests (Task 05) must still pass after interface update

### Re-render performance test (Vitest)

Verify threshold gating behavior:
- Given two consecutive RAF frames that produce the same note and cents within 1 cent → `setState` is called 0 additional times
- Given a frame that produces a different note → `setState` is called once

### Integration smoke test (Vitest)

Using mocked `AudioContext` and `PitchDetector`:
- When `start()` is called and `pitchy` returns `[440, 0.95]`:
  - `result.note === 'A'`
  - `result.frequency` is near `440` (EMA-smoothed)
  - `result.inTune === true`
  - `arcMotionValue.get()` is near `0` cents

### Manual validation (required before marking complete)

1. Open app in browser (localhost)
2. Click the start button → mic indicator shows active
3. Play a guitar note → note name updates, arc moves, frequency shows
4. Tune a string to exact pitch → note turns green, glow pulse fires
5. Stop playing → display returns to neutral/empty state
6. Click stop button → mic releases (browser mic indicator disappears)
7. Open React DevTools Profiler → confirm leaf components do NOT re-render on every RAF frame when pitch is stable

**Pass criteria:** All regression tests pass; manual validation checklist complete.

## Implementation Notes

- The `MotionValue` should be created with `useMotionValue(0)` in `App.tsx` and passed down
- In the RAF loop inside `usePitchDetector`, call `arcMotionValue?.set(smoothedCents)` on every frame — this is intentional bypassing of React for animation performance
- The threshold gate for `setState` compares the incoming result against `lastResultRef.current`:
  ```typescript
  const noteChanged = newNote !== lastResultRef.current.note;
  const centsJumped = Math.abs(newCents - lastResultRef.current.cents) > 1;
  if (noteChanged || centsJumped) {
    startTransition(() => setResult({ ... }));
    lastResultRef.current = { note: newNote, cents: newCents };
  }
  ```
- `data-mic-state` on root: `<div data-mic-state={micState}>` in `App.tsx`
- After this task, remove any hardcoded/static test data from `App.tsx` that was used in Tasks 04–06
