/**
 * Injected into the browser context via page.addInitScript before navigation.
 * Creates a synthetic MediaStream from an OscillatorNode at the given frequency
 * and overrides getUserMedia to return it.
 *
 * The AudioContext is created inside the getUserMedia override so it executes
 * after the user gesture (the Start button click), satisfying autoplay policy.
 */
export function injectFakeMic({ frequency }: { frequency: number }): void {
  Object.defineProperty(navigator, 'mediaDevices', {
    writable: true,
    configurable: true,
    value: {
      ...navigator.mediaDevices,
      getUserMedia: async () => {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const dest = ctx.createMediaStreamDestination()
        osc.frequency.value = frequency
        osc.connect(dest)
        osc.start()
        return dest.stream
      },
    },
  })
}

/** Silent stream: oscillator at 0 gain so clarity stays below threshold. */
export function injectSilentMic(): void {
  Object.defineProperty(navigator, 'mediaDevices', {
    writable: true,
    configurable: true,
    value: {
      ...navigator.mediaDevices,
      getUserMedia: async () => {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const dest = ctx.createMediaStreamDestination()
        gain.gain.value = 0
        osc.connect(gain)
        gain.connect(dest)
        osc.start()
        return dest.stream
      },
    },
  })
}

/** Denied: getUserMedia rejects with NotAllowedError. */
export function injectDeniedMic(): void {
  Object.defineProperty(navigator, 'mediaDevices', {
    writable: true,
    configurable: true,
    value: {
      ...navigator.mediaDevices,
      getUserMedia: async () => {
        throw new DOMException('Permission denied', 'NotAllowedError')
      },
    },
  })
}
