import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { DEFAULT_NOTES, withNote } from '@shared/notes.ts'
import type { NoteKey, Notes } from '@shared/notes.ts'

interface NotesContextValue {
  getNote: (key: NoteKey) => string
  /** Resolves once saved; rejects (after rolling back) when saving fails, so the editor can stay open. */
  setNote: (key: NoteKey, text: string) => Promise<void>
  loadError: string | null
}

const NotesContext = createContext<NotesContextValue | null>(null)

/** All of an account's notes, loaded once; edits apply immediately and roll back if saving fails. */
export function NotesProvider({ accountId, children }: Readonly<{ accountId: string; children: ReactNode }>) {
  const [notes, setNotes] = useState<Notes>(DEFAULT_NOTES)
  const [loadError, setLoadError] = useState<string | null>(null)
  const notesRef = useRef(notes)
  notesRef.current = notes

  useEffect(() => {
    let isCurrent = true
    window.gwHelper.notes
      .get(accountId)
      .then((result) => {
        if (isCurrent) setNotes(unwrap(result))
      })
      .catch((caught: unknown) => {
        if (isCurrent) setLoadError(toErrorMessage(caught))
      })
    return () => {
      isCurrent = false
    }
  }, [accountId])

  const setNote = useCallback(
    async (key: NoteKey, text: string) => {
      const previous = notesRef.current
      setNotes(withNote(previous, key, text))
      try {
        setNotes(unwrap(await window.gwHelper.notes.set({ accountId, key, text })))
      } catch (caught) {
        setNotes(previous)
        throw new Error(toErrorMessage(caught))
      }
    },
    [accountId]
  )

  const getNote = useCallback((key: NoteKey) => notes.notes[key] ?? '', [notes])
  const value = useMemo(() => ({ getNote, setNote, loadError }), [getNote, setNote, loadError])
  return <NotesContext value={value}>{children}</NotesContext>
}

export function useNotes(): NotesContextValue {
  const context = useContext(NotesContext)
  if (!context) throw new Error('useNotes must be used inside <NotesProvider>')
  return context
}
