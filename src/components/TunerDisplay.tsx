import { memo } from 'react'
import { NoteDisplay } from './NoteDisplay'
import { CentsArc } from './CentsArc'
import { FrequencyDisplay } from './FrequencyDisplay'
import type { PitchResult } from '../hooks/usePitchDetector'

interface TunerDisplayProps {
  result: PitchResult
}

export const TunerDisplay = memo(function TunerDisplay({ result }: TunerDisplayProps) {
  const { note, cents, inTune, frequency } = result

  return (
    <div
      className="flex flex-col items-center justify-center gap-6"
      style={{ flex: 1 }}
    >
      <NoteDisplay note={note} inTune={inTune} />
      <CentsArc cents={cents} />
      <FrequencyDisplay frequency={frequency} />
    </div>
  )
})
