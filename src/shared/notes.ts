import { z } from 'zod'

export const MAX_NOTE_LENGTH = 5000

/** Namespaced so notes for steps, collection items and achievements share one store without clashing. */
export const noteKeySchema = z.string().regex(/^(step|substep|achievement):[\w.:-]{1,200}$/)

export const noteTextSchema = z.string().max(MAX_NOTE_LENGTH)

export const notesSchema = z.object({ notes: z.record(noteKeySchema, noteTextSchema).default({}) })

export type NoteKey = z.infer<typeof noteKeySchema>
export type Notes = z.infer<typeof notesSchema>

export const DEFAULT_NOTES: Notes = { notes: {} }

export function stepNoteKey(stepId: string): NoteKey {
  return `step:${stepId}`
}

export function subStepNoteKey(stepId: string, bit: number): NoteKey {
  return `substep:${stepId}:${bit}`
}

export function achievementNoteKey(achievementId: number): NoteKey {
  return `achievement:${achievementId}`
}

/** Trims the text; blank text removes the note so the store never keeps empty entries. */
export function withNote(notes: Readonly<Notes>, key: NoteKey, text: string): Notes {
  const trimmed = text.trim()
  const { [key]: _previous, ...others } = notes.notes
  return { ...notes, notes: trimmed === '' ? others : { ...others, [key]: trimmed } }
}
