# Task 05 — Cents Arc Component

## Status

`pending`

## Objective

Build the `CentsArc` SVG component with correct arc geometry: a semicircle that fills from center toward left (flat) or right (sharp) based on a `cents` prop. This task focuses exclusively on geometry correctness — Framer Motion spring animation is wired in Task 06.

## Background

From the PRD:
- The arc visually represents deviation in the range of −50 to +50 cents
- Fills from center toward left for flat, toward right for sharp
- Center (0 cents) is visually distinct as the target position

From the tech spec:
- SVG arc using `strokeDashoffset` or SVG path transform (never `width`/`height` — triggers layout reflow)
- `aria-hidden="true"` on the SVG (decorative; info conveyed by live region)
- `transform-box: fill-box` and `transform-origin: center` on any animated `<g>` wrapper (Safari fix)
- Only `transform` and `opacity` should be animated (not geometry properties)

## Scope

### In scope

- `src/components/CentsArc.tsx` — complete SVG geometry with `strokeDashoffset` technique
- Static rendering based on `cents` prop (−50 to +50)
- Center tick mark at 0 cents
- Left/right fill behavior: flat goes left, sharp goes right
- Correct arc math: `strokeDasharray` and `strokeDashoffset` calculations
- `aria-hidden="true"` on the SVG
- `transform-box: fill-box` CSS applied to animated group wrapper (ready for Task 06)
- `React.memo` wrapper

### Out of scope

- Framer Motion / spring animation (Task 06)
- Color changes on in-tune state (Task 06)

## Deliverables

```
src/components/CentsArc.tsx          # SVG arc component
src/components/CentsArc.test.ts      # Vitest unit tests for arc math
```

## Interface

```typescript
interface CentsArcProps {
  cents: number;   // -50 to +50; values outside range are clamped
}

export const CentsArc: React.FC<CentsArcProps> = React.memo(({ cents }) => { ... });
```

## Arc Geometry Design

The arc is a semicircle (180°). Strategy using `strokeDashoffset`:

1. **SVG viewport:** e.g. `viewBox="0 0 200 110"` — wide enough for the semicircle, with padding
2. **Semicircle path:** A half-circle drawn as an SVG `<path>` or `<circle>` with `stroke` and no `fill`
3. **Total arc length:** `Math.PI * r` for a semicircle of radius `r`
4. **Center = 0 cents:** The indicator sits at the midpoint of the arc
5. **Mapping cents to offset:** cents maps linearly from −50→full-left to +50→full-right
   - At 0 cents: indicator at exact center of arc
   - Positive cents (sharp): fill extends rightward
   - Negative cents (flat): fill extends leftward
6. **`strokeDasharray`:** Set to `[fillLength, totalArcLength - fillLength]`
7. **`strokeDashoffset`:** Used to rotate the start of the dash to the correct position

### Concrete math (example with r=80):

```
totalLength = Math.PI * 80 ≈ 251.3
halfLength  = totalLength / 2 ≈ 125.7

// cents in [-50, 50]; clamp before mapping
clampedCents = Math.max(-50, Math.min(50, cents))

// fraction of arc to fill (0 = center, 0.5 = full left/right)
fraction = Math.abs(clampedCents) / 50 * 0.5

// fill length from center to indicator
fillLength = halfLength * fraction * (2 if starting from center arc length)

// strokeDasharray and strokeDashoffset depend on whether we split the arc
// or rotate a single-sided fill — pick the approach that renders cleanly
```

The exact implementation approach (two overlapping arcs vs. one arc with rotation vs. clip path) is left to the implementer. The test assertions verify the rendered output, not the internal approach.

## Tests

**Tool:** Vitest + `@testing-library/react`

### Arc rendering tests (`src/components/CentsArc.test.tsx`)

| Input `cents` | Expected visual behavior | Test assertion |
|---------------|--------------------------|----------------|
| `0` | No fill on either side; center tick visible | SVG renders; no fill arc has zero length |
| `25` | Fill on right side, half of maximum | The fill arc element exists in DOM |
| `-25` | Fill on left side, half of maximum | The fill arc element exists in DOM |
| `50` | Full fill to the right | Renders without error |
| `-50` | Full fill to the left | Renders without error |
| `75` (over range) | Clamped to 50 behavior | Does not throw; renders same as 50 |
| `-75` (over range) | Clamped to −50 behavior | Does not throw; renders same as −50 |

### Geometry unit tests (`src/utils/arcMath.test.ts` — if arc math is extracted)

If arc math helpers (e.g. `centsToStrokeDash`) are extracted to a utility:
- `centsToStrokeDash(0)` → fill length = 0
- `centsToStrokeDash(50)` → fill length = half of total arc
- `centsToStrokeDash(-50)` → fill length = half of total arc (left direction)
- Values outside ±50 → same as ±50 (clamped)

**Pass criteria:** All render tests pass; arc looks correct visually at `cents = -50, -25, 0, 25, 50` when inspected in dev server.

## Implementation Notes

- The SVG must have `aria-hidden="true"` — the information is conveyed by the live region (Task 08)
- The animated `<g>` wrapper must have `style={{ transformBox: 'fill-box', transformOrigin: 'center' }}` — required for correct Safari behavior (from tech spec)
- Use `stroke` for the arc lines (not `fill`) — allows precise control over arc length via `strokeDasharray`
- Keep the SVG viewBox and path coordinates documented with comments so Task 06 can wire Framer Motion without re-deriving geometry
- The center tick mark should be a short `<line>` element at the bottom-center of the arc
- Accent color for the arc track: `var(--color-accent)`; in-tune color `var(--color-in-tune)` applied in Task 06
