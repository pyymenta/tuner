export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

export interface NoteResult {
  note: string // e.g. "A", "G#"
  cents: number // deviation from nearest note, range approximately -50 to +50
  inTune: boolean // |cents| <= 5
}

/**
 * Converts a raw frequency in Hz to the nearest note name, cents deviation, and in-tune flag.
 *
 * Algorithm:
 *   midiNote  = 69 + round(12 * log2(hz / 440))
 *   targetHz  = 440 * 2^((midiNote - 69) / 12)
 *   cents     = 1200 * log2(hz / targetHz)
 *   inTune    = |cents| <= 5
 */
export function frequencyToNoteAndCents(hz: number): NoteResult {
  const midiNote = 69 + Math.round(12 * Math.log2(hz / 440))
  const noteIndex = ((midiNote % 12) + 12) % 12 // guard against negative modulo
  const note = NOTE_NAMES[noteIndex]

  const targetHz = 440 * Math.pow(2, (midiNote - 69) / 12)
  const cents = 1200 * Math.log2(hz / targetHz)
  const inTune = Math.abs(cents) <= 5

  return { note, cents, inTune }
}
