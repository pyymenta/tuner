# Task 04 — Static UI Shell

## Status

`pending`

## Objective

Build the complete visual structure of the tuner UI with hardcoded/static props — no live audio, no animations yet. By the end of this task, the app must look correct and be fully responsive on desktop and mobile, using the dark neon aesthetic from the PRD.

## Background

The PRD specifies:
- Dark background with glowing neon accents; premium hardware tuner aesthetic
- Single-screen layout; vertically stacked center: note name → arc indicator → frequency
- Fully responsive; no horizontal scrolling on mobile
- Microphone state clearly indicated

The tech spec specifies these components:
- `MicPermissionGate` — renders start button (idle), loading (requesting), or error (denied/error)
- `TunerDisplay` — composes `NoteDisplay`, `CentsArc` placeholder, `FrequencyDisplay`; receives `PitchResult`
- `NoteDisplay` — large centered note name; green when `inTune`
- `FrequencyDisplay` — Hz readout with `font-variant-numeric: tabular-nums`
- `App` — root; renders `MicPermissionGate` or `TunerDisplay` based on mic state

CSS layout constraints (from tech spec):
- `min-h-dvh` on root (not `100vh`)
- `padding-bottom: env(safe-area-inset-bottom)` on root container
- `overscroll-behavior: contain` on root
- Mic button: min 44×44 px, `touch-action: manipulation`
- `font-variant-numeric: tabular-nums` on `FrequencyDisplay`
- Semantic CSS custom properties: `--color-accent`, `--color-in-tune`, `--color-surface`, `--color-text-primary`, `--color-text-muted`

## Scope

### In scope

- `src/App.tsx` — wire mic state prop to gate vs. display; set `data-mic-state` attribute on root div
- `src/components/MicPermissionGate.tsx` — idle (start button), requesting (spinner), denied/error (error message)
- `src/components/TunerDisplay.tsx` — layout orchestrator; accepts static `PitchResult`
- `src/components/NoteDisplay.tsx` — renders note name; green when `inTune === true`
- `src/components/FrequencyDisplay.tsx` — renders `frequency` Hz or `---` when null
- `CentsArc` placeholder — static SVG semicircle outline (no motion yet; full geometry in Task 05)
- Refine CSS custom properties with final dark-neon palette
- All `React.memo` wrappers on leaf components

### Out of scope

- Live audio connection (Task 07)
- Framer Motion animations (Task 06)
- Full `CentsArc` geometry (Task 05)
- Accessibility ARIA attributes beyond basic semantics (Task 08)

## Deliverables

```
src/App.tsx
src/components/MicPermissionGate.tsx
src/components/TunerDisplay.tsx
src/components/NoteDisplay.tsx
src/components/FrequencyDisplay.tsx
src/components/CentsArc.tsx         # placeholder SVG outline only
src/index.css                       # updated with final color tokens and layout rules
```

## Static Props for Visual Testing

Use these hardcoded values during development to exercise all visual states:

```typescript
// In-tune state
const result = { frequency: 440, note: 'A', cents: 0, inTune: true }

// Sharp state
const result = { frequency: 445, note: 'A', cents: 19.7, inTune: false }

// Flat state
const result = { frequency: 435, note: 'A', cents: -19.9, inTune: false }

// Silent state
const result = { frequency: null, note: null, cents: 0, inTune: false }
```

## Tests

**Tool:** Vitest + `@testing-library/react`

### Component render tests (`src/components/*.test.tsx`)

**`MicPermissionGate`:**
- Renders start button when `micState === 'idle'`
- Renders loading indicator when `micState === 'requesting'`
- Renders error message when `micState === 'denied'`
- Renders error message when `micState === 'error'`
- Start button calls `onStart` prop when clicked

**`NoteDisplay`:**
- Renders note name (e.g. "A") when `note` prop is set
- Renders neutral/empty indicator when `note` is `null`
- Applies green color class/style when `inTune === true`
- Does not apply green when `inTune === false`

**`FrequencyDisplay`:**
- Renders `"440 Hz"` when `frequency = 440`
- Renders `"---"` (or equivalent) when `frequency = null`
- Frequency display element has `font-variant-numeric: tabular-nums` in computed style

**`TunerDisplay`:**
- Renders all three sub-components
- Passes correct props to each

**Pass criteria:** All component tests pass; `npm run dev` renders the correct visual on desktop and mobile (check manually at 375px and 1440px widths).

## Implementation Notes

- `React.memo` must wrap all leaf components (`NoteDisplay`, `CentsArc`, `FrequencyDisplay`) — required by vercel-react-best-practices for the re-render architecture in Task 07
- `FrequencyDisplay` must render the Hz value with `Math.round(frequency)` — display as integer per PRD requirement 4.1
- `MicPermissionGate` start button must be a `<button>` element (not a div) for keyboard navigability; full ARIA in Task 08
- The note name in `NoteDisplay` should render at a very large font size (e.g. Tailwind `text-8xl` or larger) centered on screen
- Color token values (dark neon palette suggestion):
  - `--color-surface: #0a0a0f`
  - `--color-accent: #00d4ff`
  - `--color-in-tune: #00ff88`
  - `--color-text-primary: #f0f0f5`
  - `--color-text-muted: #6b6b80`
