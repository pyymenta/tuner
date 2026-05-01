import { memo } from 'react'
import { motion, useSpring, useTransform, useReducedMotion, type MotionValue } from 'framer-motion'

interface CentsArcProps {
  centsMotionValue: MotionValue<number>
  inTune: boolean
}

// ─── Arc geometry constants ───────────────────────────────────────────────────
// viewBox: 0 0 200 110 — semicircle with padding
// Radius: 80 px, center at (100, 100)
// Arc spans 180° from left (20,100) to right (180,100), clockwise
const R = 80
const CX = 100
const CY = 100
const TOTAL_LENGTH = Math.PI * R // ≈ 251.3 px
const HALF_LEN = TOTAL_LENGTH / 2 // ≈ 125.66 px

const SPRING_CONFIG = { stiffness: 300, damping: 30 }

// Semicircle path: left endpoint → right endpoint, large-arc clockwise
const PATH_D = `M ${CX - R},${CY} A ${R},${R} 0 0,1 ${CX + R},${CY}`

export const CentsArc = memo(function CentsArc({ centsMotionValue, inTune }: CentsArcProps) {
  const shouldReduceMotion = useReducedMotion()

  // Always create spring; bypass it when reduced motion is preferred
  const centsSpring = useSpring(centsMotionValue, SPRING_CONFIG)
  const effectiveCents = shouldReduceMotion ? centsMotionValue : centsSpring

  // strokeDashoffset: positions fill start
  //   Sharp (c > 0): dash starts at center → fills rightward; offset = -HALF_LEN (constant)
  //   Flat  (c < 0): dash ends at center → fills leftward; offset = -(HALF_LEN - fillLen)
  //   At c = 0: both cases give -HALF_LEN, fill length = 0 → invisible
  const strokeDashoffset = useTransform(effectiveCents, (c: number) => {
    const clamped = Math.max(-50, Math.min(50, c))
    const fillLen = HALF_LEN * (Math.abs(clamped) / 50)
    return clamped >= 0 ? -HALF_LEN : -(HALF_LEN - fillLen)
  })

  const strokeDasharray = useTransform(effectiveCents, (c: number) => {
    const clamped = Math.max(-50, Math.min(50, c))
    const fillLen = HALF_LEN * (Math.abs(clamped) / 50)
    // gap larger than total arc ensures no wrap-around
    return `${fillLen} ${TOTAL_LENGTH + 1}`
  })

  const arcColor = inTune ? 'var(--color-in-tune)' : 'var(--color-accent)'

  return (
    <svg
      viewBox="0 0 200 110"
      width="280"
      height="154"
      aria-hidden="true"
      style={{ overflow: 'visible' }}
    >
      {/* Track arc: full semicircle, muted background */}
      <path
        d={PATH_D}
        stroke="var(--color-text-muted)"
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
        opacity={0.3}
      />

      {/* Animated group wrapper: transform-box fix for Safari coordinate drift */}
      <g style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
        {/* Animated fill arc: driven by spring-smoothed cents */}
        <motion.path
          d={PATH_D}
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
          animate={{ stroke: arcColor }}
          transition={{ duration: 0.15 }}
          style={{
            strokeDashoffset,
            strokeDasharray,
          }}
        />
      </g>

      {/* Center tick mark at 0 cents */}
      <line
        x1={CX}
        y1={CY - R - 8}
        x2={CX}
        y2={CY - R + 4}
        stroke="var(--color-text-muted)"
        strokeWidth={2}
        opacity={0.6}
      />
    </svg>
  )
})
