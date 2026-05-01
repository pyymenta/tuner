# Tuner

![CI](https://github.com/<owner>/tuner/actions/workflows/ci.yml/badge.svg)
![Security](https://github.com/<owner>/tuner/actions/workflows/security.yml/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue)

Chromatic guitar tuner in the browser. No install, no backend — just a microphone and the Web Audio API.

![Demo](docs/demo.gif)

---

## Features

- Real-time pitch detection via [`pitchy`](https://github.com/ianprime0509/pitchy) (McLeod pitch method)
- EMA-smoothed frequency with clarity gating — ignores noise below 0.85 clarity
- Cents deviation arc animated at 60 fps via Framer Motion `MotionValue` (bypasses React render cycle)
- In-tune indicator at ±5 cents
- Mobile-ready: `100dvh`, `safe-area-inset-bottom`, `overscroll-behavior: contain`

## Stack

| Layer | Library |
|---|---|
| UI | React 19 + TypeScript |
| Styling | Tailwind CSS v4 |
| Animation | Framer Motion |
| Pitch detection | pitchy |
| Unit tests | Vitest + Testing Library |
| E2E tests | Playwright (Chromium + Firefox) |

## Dev

```bash
npm run dev          # dev server → http://localhost:5173
npm run build        # tsc + vite build
npm run test         # unit tests (single run)
npm run test:watch   # unit tests (watch)
npm run test:e2e     # Playwright E2E
npm run coverage     # coverage report
```

Run a single test file:

```bash
npx vitest run src/utils/pitchUtils.test.ts
npx playwright test e2e/tuner.spec.ts --project=chromium
```

## How it works

`usePitchDetector` requests mic access, creates a read-only `AudioContext` tap, and runs a `requestAnimationFrame` loop. Each frame it feeds `Float32Array` time-domain data into the pitch detector, applies EMA smoothing, and converts the result to a note name + cents deviation. The arc animation writes directly to a Framer Motion `MotionValue` — no `setState` on every frame. React state only updates when the note changes or cents jumps by more than 1.

E2E tests inject a synthetic `MediaStream` from an `OscillatorNode` via `page.addInitScript`, so Playwright never needs a real microphone.

## License

MIT
