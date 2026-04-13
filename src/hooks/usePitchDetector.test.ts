import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Mocks ────────────────────────────────────────────────────────────────────

let mockFindPitch: ReturnType<typeof vi.fn>

vi.mock('pitchy', () => ({
  PitchDetector: {
    forFloat32Array: () => ({
      get findPitch() {
        return mockFindPitch
      },
    }),
  },
}))

// Mock RAF to run synchronously in tests
let rafCallback: (() => void) | null = null
vi.stubGlobal('requestAnimationFrame', (cb: () => void) => {
  rafCallback = cb
  return 1
})
vi.stubGlobal('cancelAnimationFrame', vi.fn())

// ─── Helper factories ─────────────────────────────────────────────────────────

function makeAnalyser() {
  return {
    fftSize: 2048,
    getFloatTimeDomainData: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  }
}

/**
 * Stub the global AudioContext constructor to return `instance` when `new AudioContext()` is called.
 * Must use a real constructor function (not an arrow fn) so `new` works correctly.
 */
function stubAudioContext(instance: object) {
  function FakeAudioContext(this: object) {
    Object.assign(this, instance)
  }
  vi.stubGlobal('AudioContext', FakeAudioContext)
}

function stubAudioContextThrows(msg: string) {
  function ThrowingAudioContext() {
    throw new Error(msg)
  }
  vi.stubGlobal('AudioContext', ThrowingAudioContext)
}

function makeMicStream() {
  return {
    getTracks: vi.fn(() => [{ stop: vi.fn() }]),
  }
}

function setupGetUserMedia(impl: () => Promise<object>) {
  const mediaDevices = {
    getUserMedia: vi.fn(impl),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
    enumerateDevices: vi.fn(),
    getSupportedConstraints: vi.fn(),
  }
  Object.defineProperty(navigator, 'mediaDevices', {
    value: mediaDevices,
    writable: true,
    configurable: true,
  })
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('usePitchDetector', () => {
  beforeEach(() => {
    mockFindPitch = vi.fn().mockReturnValue([440, 0.95])
    rafCallback = null
    vi.resetModules()
  })

  it('starts in idle state with null result', async () => {
    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())
    expect(result.current.micState).toBe('idle')
    expect(result.current.result.frequency).toBeNull()
    expect(result.current.result.note).toBeNull()
  })

  it('transitions idle → active when getUserMedia succeeds', async () => {
    const analyser = makeAnalyser()
    stubAudioContext({
      state: 'running',
      sampleRate: 44100,
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn() })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    })
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => {
      await result.current.start()
    })

    expect(result.current.micState).toBe('active')
  })

  it('transitions to denied when getUserMedia rejects with NotAllowedError', async () => {
    setupGetUserMedia(() =>
      Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
    )

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => {
      await result.current.start()
    })

    expect(result.current.micState).toBe('denied')
  })

  it('transitions to error when AudioContext constructor throws', async () => {
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))
    stubAudioContextThrows('AudioContext not supported')

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => {
      await result.current.start()
    })

    expect(result.current.micState).toBe('error')
  })

  it('transitions active → idle on stop()', async () => {
    const analyser = makeAnalyser()
    stubAudioContext({
      state: 'running',
      sampleRate: 44100,
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn() })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    })
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => {
      await result.current.start()
    })
    expect(result.current.micState).toBe('active')

    act(() => {
      result.current.stop()
    })
    expect(result.current.micState).toBe('idle')
  })

  it('EMA smoothing: two frames [440, 460] → smoothed=440 then 444', async () => {
    const analyser = makeAnalyser()
    stubAudioContext({
      state: 'running',
      sampleRate: 44100,
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn() })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    })
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))

    let callCount = 0
    mockFindPitch = vi.fn(() => {
      callCount++
      return callCount === 1 ? [440, 0.95] : [460, 0.95]
    })

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => {
      await result.current.start()
    })

    // Frame 1: smoothed = 440 (first value, no previous)
    act(() => { rafCallback?.() })
    expect(result.current.result.frequency).toBeCloseTo(440, 0)

    // Frame 2: EMA = 0.2 * 460 + 0.8 * 440 = 444
    act(() => { rafCallback?.() })
    expect(result.current.result.frequency).toBeCloseTo(444, 0)
  })

  it('silence gate: clarity < 0.85 → result is null', async () => {
    const analyser = makeAnalyser()
    stubAudioContext({
      state: 'running',
      sampleRate: 44100,
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn() })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    })
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))
    mockFindPitch = vi.fn().mockReturnValue([440, 0.5]) // low clarity

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => { await result.current.start() })
    act(() => { rafCallback?.() })

    expect(result.current.result.frequency).toBeNull()
    expect(result.current.result.note).toBeNull()
  })

  it('silence gate: freq < 80 Hz → result is null', async () => {
    const analyser = makeAnalyser()
    stubAudioContext({
      state: 'running',
      sampleRate: 44100,
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn() })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    })
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))
    mockFindPitch = vi.fn().mockReturnValue([50, 0.95])

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => { await result.current.start() })
    act(() => { rafCallback?.() })

    expect(result.current.result.frequency).toBeNull()
  })

  it('silence gate: freq > 1200 Hz → result is null', async () => {
    const analyser = makeAnalyser()
    stubAudioContext({
      state: 'running',
      sampleRate: 44100,
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn() })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    })
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))
    mockFindPitch = vi.fn().mockReturnValue([1500, 0.95])

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => { await result.current.start() })
    act(() => { rafCallback?.() })

    expect(result.current.result.frequency).toBeNull()
  })

  it('threshold gate: no setState when note and cents are stable', async () => {
    const analyser = makeAnalyser()
    stubAudioContext({
      state: 'running',
      sampleRate: 44100,
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn() })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    })
    setupGetUserMedia(() => Promise.resolve(makeMicStream()))
    mockFindPitch = vi.fn().mockReturnValue([440, 0.95])

    const { usePitchDetector } = await import('./usePitchDetector')
    const { result } = renderHook(() => usePitchDetector())

    await act(async () => { await result.current.start() })

    // Frame 1: establishes baseline
    act(() => { rafCallback?.() })
    const snapshot1 = result.current.result

    // Frame 2: same pitch → should NOT trigger new state object
    act(() => { rafCallback?.() })
    const snapshot2 = result.current.result

    expect(snapshot2).toBe(snapshot1)
  })
})
