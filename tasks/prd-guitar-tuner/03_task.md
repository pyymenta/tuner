# Task 03 — Audio Detection Hook

## Status

`pending`

## Objective

Implement `usePitchDetector` — the core React hook that manages the full AudioContext lifecycle, runs the `requestAnimationFrame` pitch detection loop, applies EMA smoothing, gates silence, and exposes a clean mic state machine to the UI.

## Background

From the tech spec:
- **Pitch detection:** `pitchy` library (McLeod Pitch Method) via `PitchDetector.forFloat32Array(2048)`
- **Loop:** `requestAnimationFrame`; auto-pauses on hidden tab; 2048-sample Float32Array buffer each frame
- **Smoothing:** EMA on raw frequency before note/cents math; `EMA_ALPHA = 0.2`
- **Silence gate:** discard results where `clarity < 0.85` OR `freq < 80` OR `freq > 1200`
- **State machine:** `idle → requesting → active → denied | error`; `active → idle` on `stop()`
- **iOS Safari:** `AudioContext` must be created/resumed inside a user-gesture handler
- **Cleanup:** `mediaStream.getTracks().forEach(t => t.stop())` + `audioContext.close()` on stop

Re-render constraints (vercel-react-best-practices):
- Raw audio data lives in `useRef`, never in state
- `setState` only when note name changes OR cents changes by >1
- `useMotionValue` for arc (updated directly in RAF loop, bypasses React — wired in Task 06)
- `startTransition` wraps `setResult(...)` calls
- Functional `setState` for all mic state transitions

## Scope

### In scope

- `src/hooks/usePitchDetector.ts`
- All constants: `CLARITY_THRESHOLD = 0.85`, `MIN_FREQ = 80`, `MAX_FREQ = 1200`, `EMA_ALPHA = 0.2`, `fftSize = 2048`
- Mic state machine with all transitions
- `start(): Promise<void>` — requests mic permission, creates AudioContext, starts RAF loop
- `stop(): void` — cancels RAF, stops tracks, closes AudioContext
- Console warnings with `[tuner:error]` prefix on permission denial and AudioContext failure
- `data-mic-state` attribute update (managed by consumer in App, not hook — hook only exposes `micState`)

### Out of scope

- `useMotionValue` wiring (Task 06)
- Any UI rendering
- Playwright / E2E tests (Task 09)

## Deliverables

```
src/hooks/usePitchDetector.ts       # Core audio hook
src/hooks/usePitchDetector.test.ts  # Vitest unit tests with mocked AudioContext
```

## Interface

```typescript
// src/hooks/usePitchDetector.ts

export type MicState = 'idle' | 'requesting' | 'active' | 'denied' | 'error';

export interface PitchResult {
  frequency: number | null;  // smoothed Hz, null when silent
  note: string | null;       // null when silent
  cents: number;             // 0 when silent
  inTune: boolean;           // false when silent
}

export interface UsePitchDetectorReturn {
  result: PitchResult;
  micState: MicState;
  start: () => Promise<void>;
  stop: () => void;
}

export function usePitchDetector(): UsePitchDetectorReturn;
```

## Tests

**Tool:** Vitest with `vi.mock` for `navigator.mediaDevices` and `pitchy`.

### State machine transitions

| Scenario | Starting state | Action | Expected final state |
|----------|---------------|--------|----------------------|
| User clicks start | `idle` | `start()` called | transitions through `requesting` → `active` |
| Permission denied | `idle` | `start()` → `getUserMedia` rejects with `NotAllowedError` | `denied` |
| AudioContext failure | `idle` | `start()` → AudioContext constructor throws | `error` |
| User stops | `active` | `stop()` called | `idle` |

### Silence gate

- When `pitchy` returns `clarity < 0.85`: `result.frequency` is `null`, `result.note` is `null`
- When `pitchy` returns `freq < 80`: result is `null`
- When `pitchy` returns `freq > 1200`: result is `null`

### EMA smoothing

- Given two consecutive frames: raw freqs `[440, 460]` with `alpha=0.2`
  - Frame 1: smoothed = `440`
  - Frame 2: smoothed = `0.2 * 460 + 0.8 * 440 = 444`
- Verify `result.frequency` reflects EMA-smoothed value, not raw `pitchy` output

### Re-render gating

- Verify `setState` is NOT called when consecutive frames produce the same note and cents within 1 cent tolerance

**Pass criteria:** All state transition and silence gate tests pass; TypeScript compiles clean.

## Implementation Notes

- Use `useRef` for: `audioContextRef`, `analyserRef`, `streamRef`, `detectorRef`, `rafIdRef`, `smoothedFreqRef`, `lastResultRef`
- Use `useState` for: `micState`, `result` (gated as above)
- The RAF loop callback must be a stable ref (`useRef<() => void>`) to avoid stale closure issues
- On unmount (`useEffect` cleanup), call `stop()` to release mic resources
- The functional form `setMicState(prev => ...)` is required for all state transitions inside async callbacks
- `startTransition` import from React — wrap `setResult(...)` to mark it as non-urgent
