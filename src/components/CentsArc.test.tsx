import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { motionValue } from 'framer-motion'
import { CentsArc } from './CentsArc'

function mv(cents: number) {
  return motionValue(cents)
}

describe('CentsArc', () => {
  it('renders SVG with aria-hidden', () => {
    const { container } = render(<CentsArc centsMotionValue={mv(0)} inTune={false} />)
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
  })

  it('renders at cents=0 without throwing and shows track path', () => {
    const { container } = render(<CentsArc centsMotionValue={mv(0)} inTune={false} />)
    const paths = container.querySelectorAll('path')
    expect(paths.length).toBeGreaterThanOrEqual(1)
  })

  it('renders fill arc at cents=25 (sharp)', () => {
    const { container } = render(<CentsArc centsMotionValue={mv(25)} inTune={false} />)
    const paths = container.querySelectorAll('path')
    expect(paths.length).toBeGreaterThanOrEqual(2)
  })

  it('renders fill arc at cents=-25 (flat)', () => {
    const { container } = render(<CentsArc centsMotionValue={mv(-25)} inTune={false} />)
    const paths = container.querySelectorAll('path')
    expect(paths.length).toBeGreaterThanOrEqual(2)
  })

  it('renders at cents=50 without error', () => {
    expect(() => render(<CentsArc centsMotionValue={mv(50)} inTune={false} />)).not.toThrow()
  })

  it('renders at cents=-50 without error', () => {
    expect(() => render(<CentsArc centsMotionValue={mv(-50)} inTune={false} />)).not.toThrow()
  })

  it('clamps cents=75 (over range) without throwing', () => {
    expect(() => render(<CentsArc centsMotionValue={mv(75)} inTune={false} />)).not.toThrow()
  })

  it('clamps cents=-75 (over range) without throwing', () => {
    expect(() => render(<CentsArc centsMotionValue={mv(-75)} inTune={false} />)).not.toThrow()
  })

  it('has the animated group wrapper with correct style for Safari', () => {
    const { container } = render(<CentsArc centsMotionValue={mv(0)} inTune={false} />)
    const g = container.querySelector('g')
    expect(g).toBeInTheDocument()
    expect(g?.style.transformBox).toBe('fill-box')
    expect(g?.style.transformOrigin).toBe('center')
  })

  it('accepts inTune=true without error', () => {
    expect(() => render(<CentsArc centsMotionValue={mv(0)} inTune={true} />)).not.toThrow()
  })
})
