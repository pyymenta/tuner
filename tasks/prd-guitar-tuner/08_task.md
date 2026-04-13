# Task 08 — Accessibility Pass

## Status

`pending`

## Objective

Bring the fully wired tuner into WCAG 2.1 Level AA compliance. This task adds all ARIA attributes, manages focus correctly, audits contrast ratios, and verifies keyboard navigation — making the tuner usable by blind users and keyboard-only users.

## Background

From the PRD accessibility requirements:
- All non-decorative visual elements: minimum contrast ratio of 4.5:1
- All interactive controls: keyboard-navigable with visible focus indicators
- Meaningful UI elements: appropriate ARIA labels for screen readers
- Animation: respects `prefers-reduced-motion` (already handled in Task 06)

From the tech spec accessibility implementation details:
- **Live regions:** `<div role="status" aria-live="polite" aria-atomic="true">` wrapping note name and frequency — screen readers announce changes without stealing focus
- **Mic button label:** `aria-label="Start tuner"` / `aria-label="Stop tuner"` (toggled); `aria-pressed` for active state
- **Decorative SVG:** `CentsArc` SVG must have `aria-hidden="true"` (already added in Task 05)
- **Focus on error:** When mic permission is denied, focus must move to the error message container (`role="alert"`) automatically
- **CSS `prefers-reduced-motion` fallback:** Global CSS rule already added in Task 01

## Scope

### In scope

- Add `role="status" aria-live="polite" aria-atomic="true"` wrapper around note name + frequency display in `TunerDisplay`
- Add `aria-label` and `aria-pressed` to the mic start/stop button in `MicPermissionGate`
- Toggle `aria-label` between `"Start tuner"` and `"Stop tuner"` based on mic state
- Implement focus management: when `micState` transitions to `denied` or `error`, auto-focus the error container (`role="alert"`)
- Verify `aria-hidden="true"` on `CentsArc` SVG (should already be present from Task 05)
- WCAG contrast audit:
  - Note name on dark background: ≥ 4.5:1
  - Frequency display on dark background: ≥ 4.5:1
  - Button text/icon on button background: ≥ 4.5:1
  - In-tune green on dark background: ≥ 4.5:1
  - Error message text: ≥ 4.5:1
- Visible focus indicator on mic button (CSS `:focus-visible` ring)
- Keyboard navigation: Tab reaches the mic button; Enter/Space activates it

### Out of scope

- Screen reader testing on physical devices (manual audit with axe-core is sufficient)
- Any new visual features

## Deliverables

```
src/components/MicPermissionGate.tsx   # aria-label, aria-pressed, focus management on error
src/components/TunerDisplay.tsx        # aria-live wrapper
src/index.css                          # :focus-visible ring styles; final contrast-verified color tokens
```

## Tests

**Tool:** Vitest + `@testing-library/react` + `jest-axe` (or `axe-core` via `@axe-core/react`)

### Automated accessibility tests (`src/components/*.test.tsx`)

Install: `npm install --save-dev jest-axe` (or `axe-core`)

**`MicPermissionGate` axe tests:**
- In `idle` state: `axe(container)` returns no violations
- In `denied` state: `axe(container)` returns no violations

**`TunerDisplay` axe tests:**
- With valid pitch result: `axe(container)` returns no violations
- With null result (silent): `axe(container)` returns no violations

**ARIA attribute tests (Vitest):**

| Scenario | Assertion |
|----------|-----------|
| `MicPermissionGate` idle state | Start button has `aria-label="Start tuner"` |
| `MicPermissionGate` active state | Stop button has `aria-label="Stop tuner"` |
| `MicPermissionGate` active state | Button has `aria-pressed="true"` |
| `MicPermissionGate` idle state | Button has `aria-pressed="false"` |
| `MicPermissionGate` denied state | Error container has `role="alert"` |
| `TunerDisplay` rendered | Note + frequency wrapper has `role="status"` and `aria-live="polite"` |
| `CentsArc` rendered | SVG element has `aria-hidden="true"` |

**Focus management tests (Vitest):**
- When `micState` transitions from `requesting` to `denied`: the error message element receives focus (`document.activeElement === errorRef.current`)
- Verify via `userEvent.tab()` that the mic button is reachable by keyboard

**Pass criteria:** All axe tests pass with zero violations; all ARIA attribute tests pass; manual keyboard walkthrough confirms Tab→button→Enter flow works.

## Implementation Notes

- Focus management: use `useEffect` watching `micState` in `MicPermissionGate`:
  ```typescript
  useEffect(() => {
    if (micState === 'denied' || micState === 'error') {
      errorRef.current?.focus();
    }
  }, [micState]);
  ```
  The error container must have `tabIndex={-1}` to be programmatically focusable without appearing in tab order
- `aria-pressed` accepts boolean: `aria-pressed={micState === 'active'}`
- For the live region, wrap both the note name AND frequency in the same `role="status"` div with `aria-atomic="true"` — this ensures the screen reader announces both values together as a unit on each update
- Contrast ratio tool: use the browser DevTools accessibility panel or https://webaim.org/resources/contrastchecker/ offline
  - If `--color-in-tune: #00ff88` (green) on `--color-surface: #0a0a0f` fails 4.5:1, darken the green to e.g. `#00d96f` until it passes
- The `:focus-visible` ring on the mic button should use `outline: 2px solid var(--color-accent)` with `outline-offset: 2px`
- `jest-axe` setup: import `{ toHaveNoViolations } from 'jest-axe'` and extend matchers in `setupTests.ts`
