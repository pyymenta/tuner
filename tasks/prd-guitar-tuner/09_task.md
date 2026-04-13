# Task 09 — E2E Tests

## Status

`pending`

## Objective

Write Playwright end-to-end tests that verify the full golden path and key edge cases of the tuner using a synthetic audio stream injected before the app loads. This validates the entire stack — pitch detection, state machine, UI updates — in a real browser environment.

## Background

From the tech spec E2E approach:
- **Tool:** Playwright
- **Synthetic audio injection:** Override `navigator.mediaDevices.getUserMedia` in `page.addInitScript` to return a fake `MediaStream` fed by a `ScriptProcessorNode` / `AudioWorkletNode` generating a known sine wave
- **Browser targets:** Chromium + Firefox (WebKit/Safari E2E scoped out until `getUserMedia` mock is stable)
- The app's `data-mic-state` attribute on the root container is used for stable selector assertions

From the PRD E2E scenarios:
- Mic granted + 440 Hz tone → note "A", cents near 0, arc at center
- Tone at 445 Hz → cents indicator visually right of center
- `prefers-reduced-motion` enabled → arc transitions are instant
- Mic permission denied → error message visible, tuner display hidden
- Silence (below clarity threshold) → note display shows neutral/empty state

## Scope

### In scope

- Playwright config (`playwright.config.ts`) targeting Chromium and Firefox
- Fake `MediaStream` injection script: generates a sine wave at a configurable frequency
- E2E test file: `e2e/tuner.spec.ts`
- All five scenarios from the tech spec
- Helper utility to generate synthetic audio at a given Hz

### Out of scope

- WebKit/Safari E2E (deferred per tech spec Known Risks)
- Visual regression screenshot tests
- Performance benchmarks

## Deliverables

```
playwright.config.ts              # Playwright config: Chromium + Firefox, baseURL
e2e/tuner.spec.ts                 # All E2E test scenarios
e2e/helpers/fakeMic.ts            # Synthetic MediaStream injection helper
```

## Playwright Config

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:5173',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

## Fake Mic Injection

```typescript
// e2e/helpers/fakeMic.ts
// Call page.addInitScript(injectFakeMic, { frequency: 440 }) before navigation

export const injectFakeMic = ({ frequency }: { frequency: number }) => {
  // Override getUserMedia to return a synthetic sine wave MediaStream
  // Implementation: create AudioContext + OscillatorNode + MediaStreamDestinationNode
  // Return the destination.stream as the resolved MediaStream
};
```

**Note:** The injection script runs in the browser context (serialized and sent to the page), so it cannot import Node modules. It must be a self-contained function or a string of browser JS.

## Test Scenarios

```
e2e/tuner.spec.ts
```

### Scenario 1: Mic granted, 440 Hz tone → note "A", in tune

```
Given: fake mic injected at 440 Hz
When: user clicks "Start tuner"
And: tone plays for 1 second
Then: note display shows "A"
And: cents deviation shown near 0 (within ±5)
And: root [data-mic-state] === "active"
And: note display has green color / in-tune indicator
```

### Scenario 2: Tone at 445 Hz → sharp indicator

```
Given: fake mic injected at 445 Hz
When: user clicks "Start tuner"
And: tone plays for 1 second
Then: note display shows "A"
And: cents value is positive (sharp; expected ~+19.7)
And: arc indicator is visually right of center
```

### Scenario 3: prefers-reduced-motion → instant transitions

```
Given: browser emulates prefers-reduced-motion: reduce
And: fake mic injected at 440 Hz
When: user clicks "Start tuner"
Then: no spring animation delay is observed (arc settles within 1 frame)
Assertion: the CSS computed animation-duration for animated elements is ≤ 1ms
```

### Scenario 4: Mic permission denied → error visible

```
Given: getUserMedia is overridden to reject with NotAllowedError
When: user clicks "Start tuner"
Then: error message is visible in DOM
And: tuner display is not rendered
And: root [data-mic-state] === "denied"
And: error container has focus (document.activeElement is the error element)
```

### Scenario 5: Silence → neutral/empty state

```
Given: fake mic injected but oscillator outputs silence (gain = 0, so clarity < 0.85)
When: user clicks "Start tuner"
And: 1 second elapses
Then: note display shows neutral/empty indicator (not a note name)
And: frequency display shows "---" or equivalent
```

## Tests — Assertions Reference

| Scenario | Playwright assertion |
|----------|---------------------|
| Note shows "A" | `expect(page.getByRole('status')).toContainText('A')` |
| In-tune state | `expect(noteEl).toHaveCSS('color', inTuneRgb)` |
| Mic active | `expect(root).toHaveAttribute('data-mic-state', 'active')` |
| Mic denied | `expect(root).toHaveAttribute('data-mic-state', 'denied')` |
| Error visible | `expect(page.getByRole('alert')).toBeVisible()` |
| Neutral state | `expect(page.getByRole('status')).not.toContainText(/^[A-G]/)` |
| Reduced motion | `expect(animatedEl).toHaveCSS('animation-duration', '0.01ms')` |

**Pass criteria:** All 5 scenarios pass on both Chromium and Firefox; `npx playwright test` exits 0 in CI.

## Implementation Notes

- The synthetic `MediaStream` must be created inside `page.addInitScript` (runs before any script on the page). Using `AudioContext` inside the script is allowed since `addInitScript` runs in the page's browser context.
- On iOS Safari in Playwright WebKit, `getUserMedia` cannot be mocked via `addInitScript` reliably — this is why WebKit is out of scope.
- Use `page.waitForTimeout(1000)` or `page.waitForFunction` (prefer the latter) to wait for pitch detection to stabilize before asserting note values.
- `prefers-reduced-motion` simulation: use `page.emulateMedia({ reducedMotion: 'reduce' })` before navigation.
- `getUserMedia` denial mock: in `addInitScript`, override `navigator.mediaDevices.getUserMedia` to return `Promise.reject(new DOMException('', 'NotAllowedError'))`.
- Silence injection: create an oscillator but connect it through a `GainNode` with `gain.value = 0`, so the stream exists (getUserMedia succeeds) but pitch clarity stays below threshold.
- CI note: Playwright requires browser binaries (`npx playwright install --with-deps`); this should be a CI setup step.
