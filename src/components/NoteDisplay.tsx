import { memo } from 'react'

interface NoteDisplayProps {
  note: string | null
  inTune: boolean
}

export const NoteDisplay = memo(function NoteDisplay({ note, inTune }: NoteDisplayProps) {
  const color = inTune ? 'var(--color-in-tune)' : 'var(--color-text-primary)'

  return (
    <div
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
    </div>
  )
})
