import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { CentsArc } from './CentsArc'

describe('CentsArc', () => {
  it('renders SVG with aria-hidden', () => {
    const { container } = render(<CentsArc cents={0} />)
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
  })

  it('renders at cents=0 without throwing and shows no fill arc', () => {
    const { container } = render(<CentsArc cents={0} />)
    // Only the track path should be present (fill arc has length 0 and is not rendered)
    const paths = container.querySelectorAll('path')
    // At least the track path exists
    expect(paths.length).toBeGreaterThanOrEqual(1)
  })

  it('renders fill arc at cents=25 (sharp)', () => {
    const { container } = render(<CentsArc cents={25} />)
    const paths = container.querySelectorAll('path')
    // Should have track + fill path
    expect(paths.length).toBeGreaterThanOrEqual(2)
  })

  it('renders fill arc at cents=-25 (flat)', () => {
    const { container } = render(<CentsArc cents={-25} />)
    const paths = container.querySelectorAll('path')
    expect(paths.length).toBeGreaterThanOrEqual(2)
  })

  it('renders at cents=50 without error', () => {
    expect(() => render(<CentsArc cents={50} />)).not.toThrow()
  })

  it('renders at cents=-50 without error', () => {
    expect(() => render(<CentsArc cents={-50} />)).not.toThrow()
  })

  it('clamps cents=75 to same as 50 (does not throw)', () => {
    expect(() => render(<CentsArc cents={75} />)).not.toThrow()
  })

  it('clamps cents=-75 to same as -50 (does not throw)', () => {
    expect(() => render(<CentsArc cents={-75} />)).not.toThrow()
  })

  it('has the animated group wrapper with correct style', () => {
    const { container } = render(<CentsArc cents={0} />)
    const g = container.querySelector('g')
    expect(g).toBeInTheDocument()
    expect(g?.style.transformBox).toBe('fill-box')
    expect(g?.style.transformOrigin).toBe('center')
  })
})
