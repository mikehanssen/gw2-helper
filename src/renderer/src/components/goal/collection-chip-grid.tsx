import { useState } from 'react'
import { BookOpen, Check, StickyNote } from 'lucide-react'
import { useNotes } from '@renderer/components/notes/notes-context.tsx'
import { NoteEditor } from '@renderer/components/notes/note-editor.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { WikiArticle } from '@renderer/components/wiki/wiki-article.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import type { SubStep } from '@shared/legendary/tracker-types.ts'
import { subStepNoteKey } from '@shared/notes.ts'

interface CollectionChipGridProps {
  /** Used to tie each chip to its detail panel. */
  id: string
  /** The collection step, so notes stay attached to the right item. */
  stepId: string
  subSteps: readonly SubStep[]
  completion: readonly boolean[]
  isSynced: boolean
}

export function CollectionChipGrid({ id, stepId, subSteps, completion, isSynced }: Readonly<CollectionChipGridProps>) {
  const [openBit, setOpenBit] = useState<number | null>(null)
  const { getNote } = useNotes()
  const open = subSteps.find((subStep) => subStep.bit === openBit)
  const panelId = `${id}-detail`

  if (!isSynced) {
    return (
      <div className="chip-grid" aria-busy="true">
        <Skeleton count={Math.min(subSteps.length, 8)} />
      </div>
    )
  }

  return (
    <>
      <div className="chip-grid">
        {subSteps.map((subStep, index) => {
          const isDone = completion[index] === true
          const isOpen = subStep.bit === openBit
          return (
            <button
              key={subStep.bit}
              type="button"
              className={isDone ? 'collection-chip collection-chip--done' : 'collection-chip'}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenBit(isOpen ? null : subStep.bit)}
            >
              <span className="collection-chip-icon" aria-hidden="true">
                <img src={subStep.iconUrl} alt="" width={24} height={24} loading="lazy" />
                {isDone && (
                  <span className="collection-chip-check">
                    <Check size={10} strokeWidth={3.5} />
                  </span>
                )}
              </span>
              <span className="collection-chip-name">{subStep.name}</span>
              {getNote(subStepNoteKey(stepId, subStep.bit)) && (
                <StickyNote size={12} strokeWidth={2} className="collection-chip-note" aria-label="Has a note" />
              )}
              <span className="visually-hidden">{isDone ? ', collected' : ', not collected'}</span>
            </button>
          )
        })}
      </div>
      {open && (
        <div id={panelId} className="chip-detail" role="region" aria-label={open.name}>
          <img src={open.iconUrl} alt="" width={40} height={40} loading="lazy" />
          <div className="chip-detail-body">
            <div className="chip-detail-name">
              {open.name}
              {open.wikiPath && (
                <WikiLink path={open.wikiPath} className="step-row-wiki" ariaLabel={`Open ${open.name} on the wiki`}>
                  <BookOpen size={13} strokeWidth={2} aria-hidden="true" />
                </WikiLink>
              )}
            </div>
            <p>{open.instruction}</p>
            {open.tip && <p className="muted">Tip: {open.tip}</p>}
            <NoteEditor noteKey={subStepNoteKey(stepId, open.bit)} subject={open.name} />
            {open.wikiPath && <WikiArticle path={open.wikiPath} />}
          </div>
        </div>
      )}
    </>
  )
}
