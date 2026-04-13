# Tasks — Chromatic Guitar Tuner

## Overview

Pure client-side React + Vite SPA that listens to the device microphone, detects pitch using the McLeod Pitch Method (`pitchy`), and provides real-time visual feedback via a Framer Motion spring arc and glow pulse. No backend; runs entirely in the browser.

## References

- PRD: `tasks/prd-guitar-tuner/prd.md`
- Tech Spec: `tasks/prd-guitar-tuner/techspec.md`

## Task List

| # | Task | Status | File |
|---|------|--------|------|
| 01 | Project Scaffold | `pending` | [01_task.md](01_task.md) |
| 02 | Pitch Math Utilities | `pending` | [02_task.md](02_task.md) |
| 03 | Audio Detection Hook | `pending` | [03_task.md](03_task.md) |
| 04 | Static UI Shell | `pending` | [04_task.md](04_task.md) |
| 05 | Cents Arc Component | `pending` | [05_task.md](05_task.md) |
| 06 | Animation & Motion | `pending` | [06_task.md](06_task.md) |
| 07 | Live Audio Integration | `pending` | [07_task.md](07_task.md) |
| 08 | Accessibility Pass | `pending` | [08_task.md](08_task.md) |
| 09 | E2E Tests | `pending` | [09_task.md](09_task.md) |

## Dependency Order

```
01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09
```

Tasks 01–03 are foundational infrastructure. Tasks 04–06 build the UI layer with static/hardcoded data. Task 07 wires live audio into the UI. Tasks 08–09 harden quality and correctness.
