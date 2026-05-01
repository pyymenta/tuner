# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # start Vite dev server at http://localhost:5173
npm run build        # tsc + vite build
npm run lint         # ESLint
npm run test         # Vitest (single run)
npm run test:watch   # Vitest (watch mode)
npm run coverage     # Vitest with v8 coverage
npm run test:e2e     # Playwright E2E (auto-starts dev server if not running)
```

Run a single Vitest test file:
```bash
npx vitest run src/utils/pitchUtils.test.ts
```

Run a single Playwright spec:
```bash
npx playwright test e2e/tuner.spec.ts --project=chromium
```

## Architecture

This is a chromatic guitar tuner — a React 19 + Vite + TypeScript SPA styled with Tailwind CSS v4 and animated with Framer Motion.

### Audio pipeline

`usePitchDetector` (`src/hooks/usePitchDetector.ts`) owns the entire audio lifecycle:
1. Calls `getUserMedia` and creates a read-only `AudioContext` tap (source → analyser, not connected to destination).
2. Runs a `requestAnimationFrame` loop that feeds `Float32Array` time-domain data into a `pitchy` `PitchDetector`.
3. Applies EMA smoothing (`α = 0.2`) on raw frequency and a clarity gate (`>= 0.85`) to suppress noise.
4. Calls `frequencyToNoteAndCents` (`src/utils/pitchUtils.ts`) which converts Hz → MIDI note → cents deviation.
5. Updates a Framer Motion `MotionValue` (`arcMotionValue`) **directly** on every frame — bypassing React's render cycle — so `CentsArc` animates at 60 fps without triggering re-renders.
6. Only calls `setState` (wrapped in `startTransition`) when the note changes or cents jumps by > 1 cent.

The `arcMotionValue` is created in `App.tsx` with `useMotionValue(0)` and passed down through `TunerDisplay` → `CentsArc`.

### State machine (`MicState`)

```
idle → requesting → active → idle
                  ↘ denied
                  ↘ error
```

`App.tsx` conditionally renders `TunerDisplay` only when `micState === 'active'`, otherwise shows only `MicPermissionGate`.

### E2E testing strategy

Playwright tests inject a fake `getUserMedia` via `page.addInitScript` (see `e2e/helpers/fakeMic.ts`) before navigation. Three helpers are available: `injectFakeMic({ frequency })` for a real tone, `injectSilentMic()` for below-threshold silence, and `injectDeniedMic()` for permission-denied flows. The dev server is auto-started by Playwright's `webServer` config.
