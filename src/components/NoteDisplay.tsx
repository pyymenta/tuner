import { memo, useEffect, useRef } from 'react'
import { motion, useAnimation, useReducedMotion } from 'framer-motion'

interface NoteDisplayProps {
  note: string | null
  inTune: boolean
}

export const NoteDisplay = memo(function NoteDisplay({ note, inTune }: NoteDisplayProps) {
  const shouldReduceMotion = useReducedMotion()
  const controls = useAnimation()
  const prevInTune = useRef(false)

  // Fire pulse only on the false → true edge; let the animation complete naturally
  useEffect(() => {
    if (inTune && !prevInTune.current && !shouldReduceMotion) {
      controls.start({
        scale: [1, 1.06, 1],
        opacity: [1, 0.72, 1],
        transition: { duration: 0.25, ease: 'easeOut' },
      })
    }
    prevInTune.current = inTune
  }, [inTune, shouldReduceMotion, controls])

  return (
    <motion.div
      animate={controls}
      className="flex items-center justify-center"
      style={{
        fontSize: 'clamp(5rem, 20vw, 9rem)',
        fontWeight: 700,
        lineHeight: 1,
        minHeight: '1em',
      }}
    >
      {/* Inner span owns the color so Framer Motion does not intercept it */}
      <span
        style={{
          color: inTune ? 'var(--color-in-tune)' : 'var(--color-text-primary)',
          transition: 'color 0.15s ease',
        }}
      >
        {note ?? '–'}
      </span>
    </motion.div>
  )
})
