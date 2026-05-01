import { memo, useEffect } from 'react'
import { motion, useAnimation, useReducedMotion } from 'framer-motion'

interface NoteDisplayProps {
  note: string | null
  inTune: boolean
}

export const NoteDisplay = memo(function NoteDisplay({ note, inTune }: NoteDisplayProps) {
  const shouldReduceMotion = useReducedMotion()
  const controls = useAnimation()

  // Trigger glow pulse once when inTune becomes true
  useEffect(() => {
    if (inTune && !shouldReduceMotion) {
      controls.start({
        scale: [1, 1.06, 1],
        opacity: [1, 0.72, 1],
        transition: { duration: 0.25, ease: 'easeOut' },
      })
    } else {
      controls.stop()
    }
  }, [inTune, shouldReduceMotion, controls])

  const color = inTune ? 'var(--color-in-tune)' : 'var(--color-text-primary)'

  return (
    <motion.div
      animate={controls}
      className="flex items-center justify-center"
      style={{
        fontSize: 'clamp(5rem, 20vw, 9rem)',
        fontWeight: 700,
        lineHeight: 1,
        color,
        transition: 'color 0.15s ease',
        minHeight: '1em',
      }}
    >
      {note ?? '–'}
    </motion.div>
  )
})
