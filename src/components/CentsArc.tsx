import { memo } from 'react'

interface CentsArcProps {
  cents: number // -50 to +50; values outside range are clamped
}

// ─── Arc geometry constants ────────────────────────────────────────────────────
// viewBox: 0 0 200 110 — semicircle with padding
// Radius: 80 px, centered at (100, 100)
// Arc spans 180° from left (270° – 90°) in SVG coords, i.e. left to right
const R = 80
const CX = 100
const CY = 100
const TOTAL_LENGTH = Math.PI * R // ~251.3 px — length of a semicircle

function computeDash(cents: number) {
  const clamped = Math.max(-50, Math.min(50, cents))
  // fraction from 0 (center) to 0.5 (full half arc)
  const fraction = Math.abs(clamped) / 50

  // fillLength goes from center outward (half the total arc = max fill)
  const fillLength = (TOTAL_LENGTH / 2) * fraction

  return { fillLength, clamped }
}

/**
 * Placeholder SVG semicircle arc showing cents deviation.
 * Full Framer Motion spring is wired in Task 06.
 *
 * Strategy: two overlapping arcs share the track.
 *   - Track arc: full semicircle, muted color
 *   - Fill arc (left or right half): accent color, length proportional to |cents|
 *
 * The semicircle path runs left→right:
 *   start = (CX - R, CY) = (20, 100)
 *   end   = (CX + R, CY) = (180, 100)
 * using a large-arc, clockwise sweep.
 */
export const CentsArc = memo(function CentsArc({ cents }: CentsArcProps) {
  const { fillLength, clamped } = computeDash(cents)
  const isSharp = clamped >= 0

  // The SVG arc path: a semicircle from left endpoint to right endpoint
  const pathD = `M ${CX - R},${CY} A ${R},${R} 0 0,1 ${CX + R},${CY}`

  // Track (background) arc: full semicircle
  const trackStyle = {
    stroke: 'var(--color-text-muted)',
    strokeWidth: 4,
    strokeLinecap: 'round' as const,
    fill: 'none',
    opacity: 0.3,
  }

  // Fill arc offset and dash calculation.
  // The arc path starts at the LEFT endpoint and progresses RIGHT.
  // For sharp (positive): fill starts from center going right
  //   → strokeDashoffset shifts the dash start to the center of the arc
  // For flat (negative): fill starts from center going left
  //   → we draw from the LEFT endpoint, offset by (halfLen - fillLen)
  const halfLen = TOTAL_LENGTH / 2

  // Build dasharray/dashoffset for the fill arc
  let fillDasharray: string
  let fillDashoffset: number

  if (isSharp) {
    // Fill the RIGHT half: dash starts at center, length = fillLength
    // dasharray: fillLength + gap; offset places dash start at center
    fillDasharray = `${fillLength} ${TOTAL_LENGTH}`
    fillDashoffset = -halfLen // negative offset → start from center going right
  } else {
    // Fill the LEFT half: dash ends at center, starting from left
    const startOffset = halfLen - fillLength
    fillDasharray = `${fillLength} ${TOTAL_LENGTH}`
    fillDashoffset = -startOffset
  }

  const fillStyle = {
    stroke: 'var(--color-accent)',
    strokeWidth: 5,
    strokeLinecap: 'round' as const,
    fill: 'none',
    strokeDasharray: fillDasharray,
    strokeDashoffset: fillDashoffset,
  }

  return (
    <svg
      viewBox="0 0 200 110"
      width="280"
      height="154"
      aria-hidden="true"
      style={{ overflow: 'visible' }}
    >
      {/* Track arc */}
      <path d={pathD} {...trackStyle} />

      {/* Fill arc */}
      {fillLength > 0 && <path d={pathD} {...fillStyle} />}

      {/* Center tick mark */}
      <line
        x1={CX}
        y1={CY - R - 8}
        x2={CX}
        y2={CY - R + 4}
        stroke="var(--color-text-muted)"
        strokeWidth={2}
        opacity={0.6}
      />

      {/* Animated group wrapper — ready for Task 06 */}
      <g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
    </svg>
  )
})
