# Task 01 — Project Scaffold

## Status

`pending`

## Objective

Initialize the Vite + React + TypeScript project with all tooling configured and the dev server running cleanly. This is the foundation every subsequent task builds on — it must be correct before any application code is written.

## Background

The tech spec mandates: React + Vite SPA, TypeScript, ESLint + Prettier, Vitest for unit tests, Tailwind CSS for styling, and CSS custom properties for semantic color tokens. No backend; runs entirely in the browser. HTTPS or localhost required for `getUserMedia` (Vite dev server satisfies this).

## Scope

### In scope

- Initialize Vite project with `react-ts` template
- Configure TypeScript (`tsconfig.json`) — strict mode
- Configure ESLint with React and TypeScript rules
- Configure Prettier
- Configure Vitest (with `@testing-library/react` and `jsdom`)
- Install and configure Tailwind CSS
- Define CSS custom properties (semantic color tokens) in global CSS:
  - `--color-accent`
  - `--color-in-tune`
  - `--color-surface`
  - `--color-text-primary`
  - `--color-text-muted`
- Add global CSS rules:
  - `min-h-dvh` on root container
  - `overscroll-behavior: contain` on root
  - `@media (prefers-reduced-motion: reduce)` universal animation kill-switch
- Install production dependencies: `pitchy`, `framer-motion`
- Install dev dependencies: `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@vitest/coverage-v8`
- Verify dev server starts cleanly (`npm run dev`)
- Verify `npm run lint` passes with zero errors
- Verify `npm test` runs (with no tests yet, should exit cleanly)

### Out of scope

- Any application components or logic
- Playwright / E2E setup (Task 09)

## Deliverables

```
vite.config.ts            # Vite config with Vitest inline config
tsconfig.json             # TypeScript strict config
.eslintrc.cjs             # ESLint rules
.prettierrc               # Prettier config
tailwind.config.ts        # Tailwind config
src/index.css             # Global CSS: custom properties, reset, motion fallback
src/main.tsx              # Vite entry point
src/App.tsx               # Placeholder component (renders "Guitar Tuner")
```

## Tests

**Tool:** Vitest

### Smoke test (verify tooling, not app logic)

Create `src/App.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react'
import App from './App'

test('renders without crashing', () => {
  render(<App />)
  expect(screen.getByText(/guitar tuner/i)).toBeInTheDocument()
})
```

**Pass criteria:**
- `npm run dev` starts without errors
- `npm run lint` exits 0, no ESLint warnings
- `npm test` runs and the smoke test passes
- TypeScript compiles with zero errors (`npx tsc --noEmit`)

## Implementation Notes

- Use Vite `react-ts` template as the starting point (`npm create vite@latest . -- --template react-ts`)
- Set `test.environment: 'jsdom'` and `test.globals: true` in `vite.config.ts` so Vitest behaves like a browser environment
- Add `@testing-library/jest-dom` matchers in a `src/setupTests.ts` file, referenced via `test.setupFiles` in Vite config
- Dark background (`--color-surface: #0d0d0f`) with neon accents (`--color-accent: #00e5ff`); exact palette values TBD in Task 04 design pass
- `src/App.tsx` at this stage is a minimal placeholder — just enough to make the smoke test pass
