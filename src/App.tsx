import { useState } from 'react'
import { MicPermissionGate } from './components/MicPermissionGate'
import { TunerDisplay } from './components/TunerDisplay'
import type { MicState, PitchResult } from './hooks/usePitchDetector'

// Static result for visual testing (will be replaced by live hook in Task 07)
const STATIC_RESULT: PitchResult = {
  frequency: 440,
  note: 'A',
  cents: 0,
  inTune: true,
}

function App() {
  const [micState, setMicState] = useState<MicState>('idle')

  const handleStart = () => setMicState('active')
  const handleStop = () => setMicState('idle')

  return (
    <div
      data-mic-state={micState}
      style={{
        minHeight: '100dvh',
        overscrollBehavior: 'contain',
        paddingBottom: 'env(safe-area-inset-bottom)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        background: 'var(--color-surface)',
      }}
    >
      {micState === 'active' ? (
        <>
          <TunerDisplay result={STATIC_RESULT} />
          <MicPermissionGate micState={micState} onStart={handleStart} onStop={handleStop} />
        </>
      ) : (
        <MicPermissionGate micState={micState} onStart={handleStart} onStop={handleStop} />
      )}
    </div>
  )
}

export default App
