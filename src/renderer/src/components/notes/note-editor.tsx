import { useId, useState } from 'react'
import { Pencil, StickyNote } from 'lucide-react'
import { useNotes } from '@renderer/components/notes/notes-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { MAX_NOTE_LENGTH } from '@shared/notes.ts'
import type { NoteKey } from '@shared/notes.ts'

interface NoteEditorProps {
  noteKey: NoteKey
  /** What the note is about, for screen-reader labels ("Note for Gift of Blood"). */
  subject: string
}

/** A small "Add note" link that becomes a saved note; editing happens in place. */
export function NoteEditor({ noteKey, subject }: Readonly<NoteEditorProps>) {
  const { getNote, setNote } = useNotes()
  const note = getNote(noteKey)
  const [draft, setDraft] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fieldId = useId()

  const save = async () => {
    if (draft === null) return
    setIsSaving(true)
    setError(null)
    try {
      await setNote(noteKey, draft)
      setDraft(null)
    } catch (caught) {
      setError(toErrorMessage(caught))
    } finally {
      setIsSaving(false)
    }
  }

  if (draft !== null) {
    return (
      <div className="note-editor">
        <label htmlFor={fieldId} className="visually-hidden">
          Note for {subject}
        </label>
        <textarea
          id={fieldId}
          className="field-input note-textarea"
          value={draft}
          maxLength={MAX_NOTE_LENGTH}
          rows={3}
          autoFocus
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setDraft(null)
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void save()
          }}
        />
        {error && (
          <p className="error-text small" role="alert">
            Could not save the note: {error}
          </p>
        )}
        <div className="note-actions">
          <span className="faint small">
            {draft.length.toLocaleString()} / {MAX_NOTE_LENGTH.toLocaleString()}
          </span>
          <button type="button" className="btn btn--secondary btn--small" onClick={() => setDraft(null)} disabled={isSaving}>
            Cancel
          </button>
          <button type="button" className="btn btn--primary btn--small" onClick={() => void save()} disabled={isSaving}>
            {isSaving ? 'Saving' : draft.trim() === '' && note ? 'Remove note' : 'Save'}
          </button>
        </div>
      </div>
    )
  }

  if (!note) {
    return (
      <button type="button" className="link-button note-add" onClick={() => setDraft('')} aria-label={`Add a note for ${subject}`}>
        <StickyNote size={13} strokeWidth={2} aria-hidden="true" />
        Add note
      </button>
    )
  }

  return (
    <div className="note-view">
      <StickyNote size={13} strokeWidth={2} aria-hidden="true" className="note-view-icon" />
      <p className="note-text">{note}</p>
      <button type="button" className="icon-button note-edit" onClick={() => setDraft(note)} aria-label={`Edit note for ${subject}`} title="Edit note">
        <Pencil size={13} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}
