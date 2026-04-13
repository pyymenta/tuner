import { memo } from 'react'

interface FrequencyDisplayProps {
  frequency: number | null
}

export const FrequencyDisplay = memo(function FrequencyDisplay({
  frequency,
}: FrequencyDisplayProps) {
  return (
    <div
      style={{
        fontVariantNumeric: 'tabular-nums',
        fontSize: '1.25rem',
        color: 'var(--color-text-muted)',
        letterSpacing: '0.05em',
        minWidth: '6ch',
        textAlign: 'center',
      }}
    >
      {frequency !== null ? `${Math.round(frequency)} Hz` : '---'}
    </div>
  )
})
