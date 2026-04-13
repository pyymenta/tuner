import { describe, it, expect } from 'vitest'
import { frequencyToNoteAndCents, NOTE_NAMES } from './pitchUtils'

describe('frequencyToNoteAndCents', () => {
  it('A4 = 440 Hz → note A, cents 0, inTune true', () => {
    const result = frequencyToNoteAndCents(440)
    expect(result.note).toBe('A')
    expect(result.cents).toBeCloseTo(0, 10)
    expect(result.inTune).toBe(true)
  })

  it('441 Hz → note A, cents ~+3.93, inTune true', () => {
    const result = frequencyToNoteAndCents(441)
    expect(result.note).toBe('A')
    expect(result.cents).toBeCloseTo(3.93, 1)
    expect(result.inTune).toBe(true)
  })

  it('445 Hz → note A, cents ~+19.7, inTune false', () => {
    const result = frequencyToNoteAndCents(445)
    expect(result.note).toBe('A')
    expect(result.cents).toBeCloseTo(19.7, 0)
    expect(result.inTune).toBe(false)
  })

  it('435 Hz → note A, cents ~-19.9, inTune false', () => {
    const result = frequencyToNoteAndCents(435)
    expect(result.note).toBe('A')
    expect(result.cents).toBeCloseTo(-19.9, 0)
    expect(result.inTune).toBe(false)
  })

  it('82.41 Hz → note E (open low E string), within ±2 cents', () => {
    const result = frequencyToNoteAndCents(82.41)
    expect(result.note).toBe('E')
    expect(Math.abs(result.cents)).toBeLessThanOrEqual(2)
    expect(result.inTune).toBe(true)
  })

  it('98.00 Hz → note G, within ±2 cents', () => {
    const result = frequencyToNoteAndCents(98.0)
    expect(result.note).toBe('G')
    expect(Math.abs(result.cents)).toBeLessThanOrEqual(2)
    expect(result.inTune).toBe(true)
  })

  it('1174.66 Hz → note D, within ±2 cents', () => {
    const result = frequencyToNoteAndCents(1174.66)
    expect(result.note).toBe('D')
    expect(Math.abs(result.cents)).toBeLessThanOrEqual(2)
    expect(result.inTune).toBe(true)
  })

  it('466.16 Hz → note A#, within ±2 cents', () => {
    const result = frequencyToNoteAndCents(466.16)
    expect(result.note).toBe('A#')
    expect(Math.abs(result.cents)).toBeLessThanOrEqual(2)
    expect(result.inTune).toBe(true)
  })

  it('261.63 Hz → note C, within ±2 cents', () => {
    const result = frequencyToNoteAndCents(261.63)
    expect(result.note).toBe('C')
    expect(Math.abs(result.cents)).toBeLessThanOrEqual(2)
    expect(result.inTune).toBe(true)
  })

  it('cents for A4=440 are exactly 0 (floating-point epsilon)', () => {
    const { cents } = frequencyToNoteAndCents(440)
    expect(Math.abs(cents)).toBeLessThan(Number.EPSILON)
  })

  it('cents are in [-50, 50] for all guitar frequencies (80–1200 Hz)', () => {
    for (let hz = 80; hz <= 1200; hz += 5) {
      const { cents } = frequencyToNoteAndCents(hz)
      expect(cents).toBeGreaterThanOrEqual(-50)
      expect(cents).toBeLessThanOrEqual(50)
    }
  })

  it('all 12 note names are reachable', () => {
    const reached = new Set<string>()
    for (let midi = 0; midi < 128; midi++) {
      const hz = 440 * Math.pow(2, (midi - 69) / 12)
      const { note } = frequencyToNoteAndCents(hz)
      reached.add(note)
    }
    for (const name of NOTE_NAMES) {
      expect(reached).toContain(name)
    }
  })
})
