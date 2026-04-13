import type { MicState } from '../hooks/usePitchDetector'

interface MicPermissionGateProps {
  micState: MicState
  onStart: () => void
  onStop: () => void
}

export function MicPermissionGate({ micState, onStart, onStop }: MicPermissionGateProps) {
  if (micState === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center gap-4" style={{ flex: 1 }}>
        <button
          onClick={onStart}
          style={{
            minWidth: 44,
            minHeight: 44,
            touchAction: 'manipulation',
            background: 'var(--color-accent)',
            color: '#000',
            border: 'none',
            borderRadius: '9999px',
            padding: '12px 32px',
            fontSize: '1.1rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Start Tuner
        </button>
      </div>
    )
  }

  if (micState === 'requesting') {
    return (
      <div className="flex flex-col items-center justify-center gap-4" style={{ flex: 1 }}>
        <div
          role="status"
          aria-label="Requesting microphone permission"
          style={{ color: 'var(--color-text-muted)', fontSize: '1rem' }}
        >
          Requesting microphone…
        </div>
      </div>
    )
  }

  if (micState === 'denied' || micState === 'error') {
    const msg =
      micState === 'denied'
        ? 'Microphone access was denied. Please allow microphone access and try again.'
        : 'An error occurred while accessing the microphone. Please try again.'

    return (
      <div className="flex flex-col items-center justify-center gap-6" style={{ flex: 1 }}>
        <div
          role="alert"
          tabIndex={-1}
          style={{
            color: '#ff6b6b',
            background: 'rgba(255,107,107,0.1)',
            border: '1px solid rgba(255,107,107,0.3)',
            borderRadius: 8,
            padding: '16px 24px',
            maxWidth: 360,
            textAlign: 'center',
            fontSize: '0.95rem',
          }}
        >
          {msg}
        </div>
        <button
          onClick={onStart}
          style={{
            minWidth: 44,
            minHeight: 44,
            touchAction: 'manipulation',
            background: 'transparent',
            color: 'var(--color-accent)',
            border: '1px solid var(--color-accent)',
            borderRadius: '9999px',
            padding: '10px 28px',
            fontSize: '1rem',
            cursor: 'pointer',
          }}
        >
          Try Again
        </button>
      </div>
    )
  }

  // micState === 'active': render a stop button below TunerDisplay
  return (
    <div className="flex justify-center" style={{ padding: '24px 0' }}>
      <button
        onClick={onStop}
        style={{
          minWidth: 44,
          minHeight: 44,
          touchAction: 'manipulation',
          background: 'transparent',
          color: 'var(--color-text-muted)',
          border: '1px solid var(--color-text-muted)',
          borderRadius: '9999px',
          padding: '8px 24px',
          fontSize: '0.9rem',
          cursor: 'pointer',
        }}
      >
        Stop
      </button>
    </div>
  )
}
