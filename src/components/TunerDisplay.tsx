import { memo } from 'react'
import { type MotionValue } from 'framer-motion'
import { NoteDisplay } from './NoteDisplay'
import { CentsArc } from './CentsArc'
import { FrequencyDisplay } from './FrequencyDisplay'
import type { PitchResult } from '../hooks/usePitchDetector'

interface TunerDisplayProps {
  result: PitchResult
  arcMotionValue: MotionValue<number>
}

export const TunerDisplay = memo(function TunerDisplay({ result, arcMotionValue }: TunerDisplayProps) {
  const { note, inTune, frequency } = result

  return (
    <div
      className="flex flex-col items-center justify-center gap-6"
      style={{ flex: 1 }}
    >
      {/* Live region: screen readers announce note + frequency changes */}
      <div role="status" aria-live="polite" aria-atomic="true">
        <NoteDisplay note={note} inTune={inTune} />
        <FrequencyDisplay frequency={frequency} />
      </div>

      {/* Decorative arc (aria-hidden — info already in live region above) */}
      <CentsArc centsMotionValue={arcMotionValue} inTune={inTune} />
    </div>
  )
})
