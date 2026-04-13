# Task 02 — Pitch Math Utilities

## Status

`pending`

## Objective

Implement and fully test `pitchUtils.ts` — the pure math layer that converts a raw frequency (Hz) into a note name, cents deviation, and in-tune boolean. All subsequent UI and audio work depends on this being correct.

## Background

The tech spec specifies MIDI-based note mapping:
- `midiNote = 69 + round(12 * log2(hz / 440))`
- `noteIndex = midiNote % 12`
- `cents = 1200 * log2(hz / targetHz)` where `targetHz = 440 * 2^((midiNote - 69) / 12)`
- `inTune = |cents| <= 5`
- Reference pitch: A4 = 440 Hz (fixed, not configurable)
- Note names: `['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']`

No DOM, no Web Audio API — pure math. This module has no side effects.

## Scope

### In scope

- Implement `src/utils/pitchUtils.ts`:
  - `NOTE_NAMES` constant array
  - `frequencyToNoteAndCents(hz: number): NoteResult`
  - Return type: `{ note: string; cents: number; inTune: boolean }`
  - Export all constants and types

### Out of scope

- Silence gating (lives in `usePitchDetector`, Task 03)
- EMA smoothing (lives in `usePitchDetector`, Task 03)
- Any UI or hook code

## Deliverables

```
src/utils/pitchUtils.ts         # Pure pitch math functions and constants
src/utils/pitchUtils.test.ts    # Vitest unit tests
```

## Interface

```typescript
// src/utils/pitchUtils.ts

export const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'] as const;

export interface NoteResult {
  note: string;    // e.g. "A", "G#"
  cents: number;   // deviation from nearest note, range approximately -50 to +50
  inTune: boolean; // |cents| <= 5
}

export function frequencyToNoteAndCents(hz: number): NoteResult;
```

## Tests

**Tool:** Vitest — no mocks required, pure function tests.

### Test cases (`src/utils/pitchUtils.test.ts`)

| Input (Hz) | Expected note | Expected cents | Expected inTune |
|------------|---------------|----------------|-----------------|
| `440` | `'A'` | `0` | `true` |
| `441` | `'A'` | `~+3.93` | `true` |
| `445` | `'A'` | `~+19.7` | `false` |
| `435` | `'A'` | `~-19.9` | `false` |
| `82.41` | `'E'` | within ±2 cents of 0 | `true` |
| `98.00` | `'G'` | within ±2 cents of 0 | `true` |
| `1174.66` | `'D'` | within ±2 cents of 0 | `true` |
| `466.16` | `'A#'` | within ±2 cents of 0 | `true` |
| `261.63` | `'C'` | within ±2 cents of 0 | `true` |

### Boundary and precision tests

- Cents for A4 = 440 Hz must be exactly `0` (or within floating-point epsilon)
- Cents range: for any valid guitar frequency (80–1200 Hz), returned cents must be in `[-50, 50]`
- All 12 note names must be reachable — test that each note in `NOTE_NAMES` is returned for at least one frequency

**Pass criteria:** All test cases pass; `npx tsc --noEmit` shows zero type errors in this file.

## Implementation Notes

- Use `Math.round` (not `Math.floor`) for the MIDI note calculation so the mapping always snaps to the nearest semitone
- `cents` can be slightly outside ±50 only at the exact boundary between two notes; the UI clamps display to ±50 (handled in `CentsArc`, Task 05) — the utility itself does not clamp
- Keep the function pure and dependency-free; no imports from external libraries
