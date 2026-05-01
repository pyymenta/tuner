import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { NoteDisplay } from './NoteDisplay'

describe('NoteDisplay', () => {
  it('renders the note name when note prop is set', () => {
    render(<NoteDisplay note="A" inTune={false} />)
    expect(screen.getByText('A')).toBeInTheDocument()
  })

  it('renders neutral indicator (–) when note is null', () => {
    render(<NoteDisplay note={null} inTune={false} />)
    expect(screen.getByText('–')).toBeInTheDocument()
  })

  it('applies in-tune color when inTune is true', () => {
    const { container } = render(<NoteDisplay note="A" inTune={true} />)
    // Color lives on the inner <span>, not the motion.div wrapper
    const span = container.querySelector('span') as HTMLElement
    expect(span.style.color).toBe('var(--color-in-tune)')
  })

  it('does not apply in-tune color when inTune is false', () => {
    const { container } = render(<NoteDisplay note="A" inTune={false} />)
    const span = container.querySelector('span') as HTMLElement
    expect(span.style.color).not.toBe('var(--color-in-tune)')
  })
})
