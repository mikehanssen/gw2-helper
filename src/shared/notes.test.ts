import { describe, expect, it } from 'vitest'
import {
  DEFAULT_NOTES,
  MAX_NOTE_LENGTH,
  achievementNoteKey,
  noteKeySchema,
  notesSchema,
  stepNoteKey,
  subStepNoteKey,
  withNote
} from '@shared/notes.ts'

describe('note keys', () => {
  it('test_keyHelpers_buildValidNamespacedKeys', () => {
    const keys = [stepNoteKey('obsidian.precursors.arcanum-head'), subStepNoteKey('envoy.gifts', 3), achievementNoteKey(5585)]

    expect(keys).toEqual(['step:obsidian.precursors.arcanum-head', 'substep:envoy.gifts:3', 'achievement:5585'])
    for (const key of keys) expect(noteKeySchema.safeParse(key).success).toBe(true)
  })

  it('test_noteKeySchema_unknownNamespaceOrSpecialCharacters_isRejected', () => {
    expect(noteKeySchema.safeParse('other:1').success).toBe(false)
    expect(noteKeySchema.safeParse('step:a b').success).toBe(false)
    expect(noteKeySchema.safeParse('step:__proto__<script>').success).toBe(false)
  })

  it('test_notesSchema_tooLongText_isRejected', () => {
    expect(notesSchema.safeParse({ notes: { 'step:a': 'x'.repeat(MAX_NOTE_LENGTH + 1) } }).success).toBe(false)
  })
})

describe('withNote', () => {
  it('test_withNote_text_isTrimmedAndStored', () => {
    expect(withNote(DEFAULT_NOTES, 'step:a', '  farm daily  ').notes).toEqual({ 'step:a': 'farm daily' })
  })

  it('test_withNote_blankText_removesNote', () => {
    expect(withNote({ notes: { 'step:a': 'x', 'step:b': 'y' } }, 'step:a', '   ').notes).toEqual({ 'step:b': 'y' })
  })

  it('test_withNote_doesNotMutateInput', () => {
    const notes = { notes: { 'step:a': 'x' } }

    withNote(notes, 'step:a', 'changed')

    expect(notes.notes).toEqual({ 'step:a': 'x' })
  })
})
