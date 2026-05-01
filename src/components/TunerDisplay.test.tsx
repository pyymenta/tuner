import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { motionValue } from 'framer-motion'
import { TunerDisplay } from './TunerDisplay'
import type { PitchResult } from '../hooks/usePitchDetector'

const arcMV = motionValue(0)

const result: PitchResult = {
  frequency: 440,
  note: 'A',
  cents: 0,
  inTune: true,
}

describe('TunerDisplay', () => {
  it('renders note display', () => {
    render(<TunerDisplay result={result} arcMotionValue={arcMV} />)
    expect(screen.getByText('A')).toBeInTheDocument()
  })

  it('renders frequency display', () => {
    render(<TunerDisplay result={result} arcMotionValue={arcMV} />)
    expect(screen.getByText('440 Hz')).toBeInTheDocument()
  })

  it('renders SVG arc (aria-hidden)', () => {
    const { container } = render(<TunerDisplay result={result} arcMotionValue={arcMV} />)
    const svg = container.querySelector('svg[aria-hidden="true"]')
    expect(svg).toBeInTheDocument()
  })

  it('wraps note + frequency in aria-live status region', () => {
    const { container } = render(<TunerDisplay result={result} arcMotionValue={arcMV} />)
    const liveRegion = container.querySelector('[role="status"][aria-live="polite"][aria-atomic="true"]')
    expect(liveRegion).toBeInTheDocument()
  })

  it('passes null note to NoteDisplay correctly', () => {
    const silentResult: PitchResult = {
      frequency: null,
      note: null,
      cents: 0,
      inTune: false,
    }
    render(<TunerDisplay result={silentResult} arcMotionValue={arcMV} />)
    expect(screen.getByText('–')).toBeInTheDocument()
    expect(screen.getByText('---')).toBeInTheDocument()
  })
})
