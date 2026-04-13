# Technical Specification — Chromatic Guitar Tuner

## Executive Summary

The tuner is a pure client-side React + Vite SPA. Audio capture and pitch detection run entirely in the browser using the Web Audio API and the `pitchy` library (McLeod Pitch Method). A `requestAnimationFrame` loop feeds time-domain samples to `pitchy` each frame, applies exponential moving average (EMA) smoothing, and derives note/cents from the result. Framer Motion drives all UI animations — a spring-based arc indicator and a conditional glow pulse for the in-tune state. No backend, no data transmission, no authentication.

## System Architecture

### Component Overview

| Component | Responsibility |
|---|---|
| `usePitchDetector` | Core audio hook: AudioContext lifecycle, RAF loop, EMA smoothing, silence gating, mic state machine |
| `App` | Root component; renders `MicPermissionGate` or `TunerDisplay` depending on mic state |
| `MicPermissionGate` | Renders the start button (idle), a loading indicator (requesting), or an error message (denied/error) |
| `TunerDisplay` | Composes `NoteDisplay`, `CentsArc`, and `FrequencyDisplay`; passes `PitchResult` down |
| `NoteDisplay` | Renders the note name; applies green color and glow pulse when `inTune === true` |
| `CentsArc` | SVG semicircle arc driven by a Framer Motion spring; fills left (flat) or right (sharp) from center |
| `FrequencyDisplay` | Renders `frequency` rounded to the nearest Hz |
| `pitchUtils` | Pure functions: `frequencyToNote`, `frequencyToCents`, `frequencyToNoteAndCents` |

Data flows in one direction: `usePitchDetector` → `App` state → `TunerDisplay` → leaf components.

## Implementation Design

### Key Interfaces

```typescript
// pitchUtils.ts
interface NoteResult {
  note: string;      // e.g. "A", "G#"
  cents: number;     // deviation from target, -50 to +50
  inTune: boolean;   // |cents| <= 5
}

function frequencyToNoteAndCents(hz: number): NoteResult;

// usePitchDetector.ts
type MicState = 'idle' | 'requesting' | 'active' | 'denied' | 'error';

interface PitchResult {
  frequency: number | null;  // smoothed Hz, null when silent
  note: string | null;
  cents: number;
  inTune: boolean;
}

interface UsePitchDetectorReturn {
  result: PitchResult;
  micState: MicState;
  start: () => Promise<void>;
  stop: () => void;
}
```

### Data Models

**Note lookup constants (`pitchUtils.ts`):**
- `NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']`
- Reference pitch: `A4 = 440 Hz`
- MIDI-based mapping: `midiNote = 69 + round(12 * log2(hz / 440))`; `noteIndex = midiNote % 12`
- Cents: `1200 * log2(hz / targetHz)` where `targetHz = 440 * 2^((midiNote - 69) / 12)`

**Silence gate constants:**
- `CLARITY_THRESHOLD = 0.85`
- `MIN_FREQ = 80` Hz, `MAX_FREQ = 1200` Hz
- `EMA_ALPHA = 0.2`

**Audio context config:**
- `AnalyserNode.fftSize = 2048` (2048-sample Float32Array buffer)
- One `AudioContext` instance per session (created on user gesture to satisfy browser autoplay policy)

### API Endpoints

None. The app is a fully static SPA with no server communication.

## Integration Points

**Web Audio API / MediaDevices (browser built-in):**
- `navigator.mediaDevices.getUserMedia({ audio: true })` — requires a secure context (HTTPS or localhost).
- `AudioContext → MediaStreamSourceNode → AnalyserNode`. The analyser is not connected to the destination; it is read-only.
- On iOS Safari, `AudioContext` must be created (or resumed) inside a user-gesture handler.
- On `stop()`: call `mediaStream.getTracks().forEach(t => t.stop())` and `audioContext.close()` to release the microphone indicator.

**`pitchy` (npm):**
- `PitchDetector.forFloat32Array(analyserNode.fftSize)` — instantiated once, reused each frame.
- `detector.findPitch(buffer, audioContext.sampleRate)` returns `[frequency, clarity]`.

**Framer Motion:**
- `useMotionValue` + `useSpring` for the arc position (spring config: `stiffness: 300, damping: 30`).
- `motion.path` / `motion.g` on SVG elements for declarative animation.
- `animate` prop on `NoteDisplay` triggers the glow keyframe sequence when `inTune` transitions to `true`.
- All spring and keyframe animations are disabled when `prefers-reduced-motion` is set (use `useReducedMotion()` hook from Framer Motion).

## Testing Approach

### Unit Tests

**Tool:** Vitest

**Targets:** all functions in `pitchUtils.ts` — isolated pure functions with no DOM dependency.

| Test scenario | Assertion |
|---|---|
| `frequencyToNoteAndCents(440)` | `{ note: 'A', cents: 0, inTune: true }` |
| `frequencyToNoteAndCents(445)` | cents ≈ +19.7, `inTune: false` |
| `frequencyToNoteAndCents(82.41)` | note = `'E'` (E2, open low string) |
| `frequencyToNoteAndCents(1174.66)` | note = `'D'` (D6, upper guitar range) |
| Silence gate: clarity `< 0.85` | returns `null` pitch result |
| Silence gate: freq out of 80–1200 range | returns `null` pitch result |

No DOM or Web Audio API mocks are needed for these tests.

### Integration Tests

`usePitchDetector` hook logic (audio loop, EMA, state transitions) can be tested by mocking `AudioContext` and `PitchDetector` with Vitest's `vi.mock`. Focus on state machine transitions: `idle → requesting → active`, `requesting → denied`, and `active → idle` on `stop()`.

### E2E Tests

**Tool:** Playwright

**Approach:** Inject a synthetic `MediaStream` by overriding `navigator.mediaDevices.getUserMedia` in Playwright's `page.addInitScript`. Feed a known sine wave (e.g. 440 Hz) via a `ScriptProcessorNode` / `AudioWorkletNode` to the app's audio pipeline.

| Scenario | Assertion |
|---|---|
| User grants mic, 440 Hz tone | Note display shows "A", cents near 0, arc at center |
| Tone at 445 Hz | Cents indicator visually right of center |
| `prefers-reduced-motion` enabled | Arc transitions are instant (no spring delay) |
| Mic permission denied | Error message visible, tuner display hidden |
| Silence (below clarity threshold) | Note display shows neutral/empty state |

## Development Sequencing

### Build Order

1. **Vite + React + TypeScript scaffold** — baseline project, ESLint + Prettier, Vitest configured.
2. **`pitchUtils.ts` + unit tests** — pure functions first; all tests must pass before any UI work begins.
3. **`usePitchDetector` hook** — AudioContext lifecycle, RAF loop, EMA, silence gate; unit tests with mocked AudioContext.
4. **Static UI shell** — `MicPermissionGate`, `TunerDisplay`, `NoteDisplay`, `FrequencyDisplay` with hardcoded/static props; no animations yet.
5. **`CentsArc` SVG component** — static SVG semicircle with correct geometry; verify arc path math independently.
6. **Framer Motion wiring** — connect `useSpring` to arc, add glow pulse on `NoteDisplay`, wire `useReducedMotion`.
7. **Accessibility pass** — ARIA labels, focus management on start/stop button, contrast audit.
8. **Playwright E2E tests** — fake audio stream injection, full golden-path and edge-case scenarios.

### Technical Dependencies

- HTTPS or localhost required for `getUserMedia` (Vite dev server satisfies this with `--host`).
- `pitchy` must be added as a production dependency (`npm install pitchy`).
- `framer-motion` must be added as a production dependency.
- Playwright requires a separate dev dependency install and browser binary download.

## Monitoring and Observability

No server-side observability is applicable. Browser-side diagnostic concerns:

- **Console warnings** on `AudioContext` creation failure or `getUserMedia` rejection, using structured log messages (`[tuner:error]` prefix) to aid debugging in the field.
- **`micState` exposure** — the mic state machine value (`idle | requesting | active | denied | error`) should be reflected in a `data-mic-state` attribute on the root container for testability and potential future observability tooling.
- No analytics, telemetry, or external reporting.

## Technical Considerations

### Key Decisions

| Decision | Rationale | Rejected alternative |
|---|---|---|
| `pitchy` (McLeod Pitch Method) over autocorrelation | More accurate on lower guitar frequencies (E2 ~82 Hz) where autocorrelation produces octave errors | Custom autocorrelation (cwilso/PitchDetect pattern) |
| `requestAnimationFrame` loop | CPU-efficient, auto-pauses on hidden tab, aligns with 60fps render budget | `setInterval` — wastes CPU when tab is hidden |
| EMA smoothing (α=0.2) on frequency before cents | Reduces display jitter without perceptible lag; applied before note/cents math | Smoothing the cents value directly (distorts note boundary behavior) |
| SVG arc with Framer Motion spring | Gives precise geometric control over arc geometry; spring physics matches PRD "physical feel" requirement | Canvas 2D (harder to animate with React; no DOM diffing) |
| Clarity threshold only (0.85) for silence | Sufficient for guitar in typical environments; single parameter to tune | RMS + clarity gating (added complexity, marginal benefit for this use case) |

### Known Risks

| Risk | Mitigation |
|---|---|
| iOS Safari requires user gesture before `AudioContext.resume()` | The start button click handler creates and resumes the `AudioContext` synchronously inside the gesture |
| Safari mobile may limit `AnalyserNode.fftSize` to 2048 max | 2048 is already the chosen size; no risk |
| `pitchy` performance on low-end mobile at 60fps (2048-sample buffer each frame) | 2048-sample MPM runs in ~1ms; acceptable. If profiling shows jitter, reduce to 30fps with a frame-skip counter |
| E2E fake audio injection complexity (Safari WebKit in Playwright) | Scope Safari E2E to Chromium + Firefox initially; add WebKit once `getUserMedia` mock is stable |

### Standards Compliance

No project skills were found in `.claude/skills/`. The following external standards apply per the PRD:

- **WCAG 2.1 Level AA** — contrast ratio ≥ 4.5:1, keyboard navigation, ARIA labels, `prefers-reduced-motion` support.
- **Web Audio API secure context** — app must be served over HTTPS or localhost.
- **Browser targets** — latest 2 major versions of Chrome, Firefox, and Safari (desktop + mobile).

### Relevant and Dependent Files

```
tasks/prd-guitar-tuner/prd.md          # Source requirements
docs/tuner-prompt.md                   # Tech stack decisions (React+Vite, pitchy, Framer Motion)
src/hooks/usePitchDetector.ts          # (to be created) Core audio hook
src/utils/pitchUtils.ts                # (to be created) Pure pitch math functions
src/components/TunerDisplay.tsx        # (to be created) Main display orchestrator
src/components/CentsArc.tsx            # (to be created) SVG arc with Framer Motion spring
src/components/NoteDisplay.tsx         # (to be created) Note name + in-tune glow
src/components/FrequencyDisplay.tsx    # (to be created) Hz readout
src/components/MicPermissionGate.tsx   # (to be created) Permission/error states
src/App.tsx                            # (to be created) Root component
vite.config.ts                         # (to be created) Vite + Vitest config
playwright.config.ts                   # (to be created) E2E config
```
