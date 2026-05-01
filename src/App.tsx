import { useMotionValue } from 'framer-motion'
import { MicPermissionGate } from './components/MicPermissionGate'
import { TunerDisplay } from './components/TunerDisplay'
import { usePitchDetector } from './hooks/usePitchDetector'

function App() {
  const arcMotionValue = useMotionValue(0)
  const { result, micState, start, stop } = usePitchDetector(arcMotionValue)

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
          <TunerDisplay result={result} arcMotionValue={arcMotionValue} />
          <MicPermissionGate micState={micState} onStart={start} onStop={stop} />
        </>
      ) : (
        <MicPermissionGate micState={micState} onStart={start} onStop={stop} />
      )}
    </div>
  )
}

export default App
