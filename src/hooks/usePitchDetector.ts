import { useState, useRef, useEffect, useCallback, startTransition } from 'react'
import { PitchDetector } from 'pitchy'
import { type MotionValue } from 'framer-motion'
import { frequencyToNoteAndCents } from '../utils/pitchUtils'

// ─── Constants ───────────────────────────────────────────────────────────────
const CLARITY_THRESHOLD = 0.85
const MIN_FREQ = 80
const MAX_FREQ = 1200
const EMA_ALPHA = 0.2
const FFT_SIZE = 2048

// ─── Types ────────────────────────────────────────────────────────────────────
export type MicState = 'idle' | 'requesting' | 'active' | 'denied' | 'error'

export interface PitchResult {
  frequency: number | null // smoothed Hz, null when silent
  note: string | null // null when silent
  cents: number // 0 when silent
  inTune: boolean // false when silent
}

export interface UsePitchDetectorReturn {
  result: PitchResult
  micState: MicState
  start: () => Promise<void>
  stop: () => void
}

const SILENT_RESULT: PitchResult = {
  frequency: null,
  note: null,
  cents: 0,
  inTune: false,
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function usePitchDetector(
  arcMotionValue?: MotionValue<number>
): UsePitchDetectorReturn {
  const [micState, setMicState] = useState<MicState>('idle')
  const [result, setResult] = useState<PitchResult>(SILENT_RESULT)

  // Refs for audio objects (never in state — no React re-render on update)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const detectorRef = useRef<PitchDetector<Float32Array> | null>(null)
  const rafIdRef = useRef<number | null>(null)
  const smoothedFreqRef = useRef<number | null>(null)

  // Tracks last committed state to implement threshold-gated setState
  const lastResultRef = useRef<{ note: string | null; cents: number }>({
    note: null,
    cents: 0,
  })

  // Stable RAF callback ref (avoids stale closures)
  const loopRef = useRef<() => void>(() => {})

  const stop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    analyserRef.current = null
    detectorRef.current = null
    smoothedFreqRef.current = null
    lastResultRef.current = { note: null, cents: 0 }

    arcMotionValue?.set(0)
    setMicState((prev) => (prev === 'active' ? 'idle' : prev))
    startTransition(() => setResult(SILENT_RESULT))
  }, [arcMotionValue])

  const start = useCallback(async (): Promise<void> => {
    setMicState(() => 'requesting')

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (err) {
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      console.warn('[tuner:error] Mic permission error:', err)
      setMicState(() => (isDenied ? 'denied' : 'error'))
      return
    }

    let audioContext: AudioContext
    try {
      audioContext = new AudioContext()
      if (audioContext.state === 'suspended') {
        await audioContext.resume()
      }
    } catch (err) {
      console.warn('[tuner:error] AudioContext creation failed:', err)
      stream.getTracks().forEach((t) => t.stop())
      setMicState(() => 'error')
      return
    }

    streamRef.current = stream
    audioContextRef.current = audioContext

    const analyser = audioContext.createAnalyser()
    analyser.fftSize = FFT_SIZE
    analyserRef.current = analyser

    const source = audioContext.createMediaStreamSource(stream)
    source.connect(analyser)
    // Intentionally NOT connected to destination (read-only tap)

    detectorRef.current = PitchDetector.forFloat32Array(FFT_SIZE)

    setMicState(() => 'active')

    // Define the RAF loop on the stable ref
    const buffer = new Float32Array(FFT_SIZE)
    loopRef.current = () => {
      const analyserNode = analyserRef.current
      const detector = detectorRef.current
      const ctx = audioContextRef.current

      if (!analyserNode || !detector || !ctx) return

      analyserNode.getFloatTimeDomainData(buffer)
      const [rawFreq, clarity] = detector.findPitch(buffer, ctx.sampleRate)

      // Silence gate
      if (clarity < CLARITY_THRESHOLD || rawFreq < MIN_FREQ || rawFreq > MAX_FREQ) {
        smoothedFreqRef.current = null
        arcMotionValue?.set(0)

        const last = lastResultRef.current
        if (last.note !== null || last.cents !== 0) {
          lastResultRef.current = { note: null, cents: 0 }
          startTransition(() => setResult(SILENT_RESULT))
        }
        rafIdRef.current = requestAnimationFrame(loopRef.current)
        return
      }

      // EMA smoothing on raw frequency
      const prev = smoothedFreqRef.current
      const smoothed = prev === null ? rawFreq : EMA_ALPHA * rawFreq + (1 - EMA_ALPHA) * prev
      smoothedFreqRef.current = smoothed

      const { note, cents, inTune } = frequencyToNoteAndCents(smoothed)

      // Update arc motion value on every frame — bypasses React render cycle
      arcMotionValue?.set(cents)

      // Threshold-gated setState: only update when note changes or cents jumps > 1
      const last = lastResultRef.current
      const noteChanged = note !== last.note
      const centsJumped = Math.abs(cents - last.cents) > 1
      if (noteChanged || centsJumped) {
        lastResultRef.current = { note, cents }
        startTransition(() => setResult({ frequency: smoothed, note, cents, inTune }))
      }

      rafIdRef.current = requestAnimationFrame(loopRef.current)
    }

    rafIdRef.current = requestAnimationFrame(loopRef.current)
  }, [arcMotionValue])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
      audioContextRef.current?.close().catch(() => {})
    }
  }, [])

  return { result, micState, start, stop }
}
