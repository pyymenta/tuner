import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { MicPermissionGate } from './MicPermissionGate'

const noop = () => {}

describe('MicPermissionGate', () => {
  it('renders start button when micState is idle', () => {
    render(<MicPermissionGate micState="idle" onStart={noop} onStop={noop} />)
    expect(screen.getByRole('button', { name: /start tuner/i })).toBeInTheDocument()
  })

  it('renders loading indicator when micState is requesting', () => {
    render(<MicPermissionGate micState="requesting" onStart={noop} onStop={noop} />)
    expect(screen.getByText(/requesting microphone/i)).toBeInTheDocument()
  })

  it('renders error message when micState is denied', () => {
    render(<MicPermissionGate micState="denied" onStart={noop} onStop={noop} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/denied/i)).toBeInTheDocument()
  })

  it('renders error message when micState is error', () => {
    render(<MicPermissionGate micState="error" onStart={noop} onStop={noop} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/error/i)).toBeInTheDocument()
  })

  it('start button calls onStart when clicked', async () => {
    const onStart = vi.fn()
    render(<MicPermissionGate micState="idle" onStart={onStart} onStop={noop} />)
    await userEvent.click(screen.getByRole('button', { name: /start tuner/i }))
    expect(onStart).toHaveBeenCalledOnce()
  })

  // ─── Task 08: ARIA attribute tests ──────────────────────────────────────────

  it('idle state: start button has aria-label="Start tuner"', () => {
    render(<MicPermissionGate micState="idle" onStart={noop} onStop={noop} />)
    expect(screen.getByRole('button', { name: 'Start tuner' })).toBeInTheDocument()
  })

  it('idle state: start button does not have aria-pressed (not a toggle)', () => {
    render(<MicPermissionGate micState="idle" onStart={noop} onStop={noop} />)
    const btn = screen.getByRole('button', { name: 'Start tuner' })
    expect(btn).not.toHaveAttribute('aria-pressed')
  })

  it('active state: stop button has aria-label="Stop tuner"', () => {
    render(<MicPermissionGate micState="active" onStart={noop} onStop={noop} />)
    expect(screen.getByRole('button', { name: 'Stop tuner' })).toBeInTheDocument()
  })

  it('active state: stop button has aria-pressed="true"', () => {
    render(<MicPermissionGate micState="active" onStart={noop} onStop={noop} />)
    const btn = screen.getByRole('button', { name: 'Stop tuner' })
    expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  it('denied state: error container has role="alert"', () => {
    render(<MicPermissionGate micState="denied" onStart={noop} onStop={noop} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('error state: error container has role="alert"', () => {
    render(<MicPermissionGate micState="error" onStart={noop} onStop={noop} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
