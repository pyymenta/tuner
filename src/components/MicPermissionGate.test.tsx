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
})
