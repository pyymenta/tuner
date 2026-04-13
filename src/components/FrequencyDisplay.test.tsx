import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { FrequencyDisplay } from './FrequencyDisplay'

describe('FrequencyDisplay', () => {
  it('renders the Hz value when frequency is provided', () => {
    render(<FrequencyDisplay frequency={440} />)
    expect(screen.getByText('440 Hz')).toBeInTheDocument()
  })

  it('renders --- when frequency is null', () => {
    render(<FrequencyDisplay frequency={null} />)
    expect(screen.getByText('---')).toBeInTheDocument()
  })

  it('rounds the frequency to the nearest integer', () => {
    render(<FrequencyDisplay frequency={440.7} />)
    expect(screen.getByText('441 Hz')).toBeInTheDocument()
  })

  it('has tabular-nums font variant', () => {
    const { container } = render(<FrequencyDisplay frequency={440} />)
    const el = container.firstElementChild as HTMLElement
    expect(el.style.fontVariantNumeric).toBe('tabular-nums')
  })
})
