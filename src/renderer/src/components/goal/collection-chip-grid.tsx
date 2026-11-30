import { useState } from 'react'
import { BookOpen, Check } from 'lucide-react'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import type { SubStep } from '@shared/legendary/tracker-types.ts'

interface CollectionChipGridProps {
  /** Used to tie each chip to its detail panel. */
  id: string
  subSteps: readonly SubStep[]
  completion: readonly boolean[]
  isSynced: boolean
}

export function CollectionChipGrid({ id, subSteps, completion, isSynced }: Readonly<CollectionChipGridProps>) {
  const [openBit, setOpenBit] = useState<number | null>(null)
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
              <span className="visually-hidden">{isDone ? ', collected' : ', not collected'}</span>
            </button>
          )
        })}
      </div>
      {open && (
        <div id={panelId} className="chip-detail" role="region" aria-label={open.name}>
          <img src={open.iconUrl} alt="" width={40} height={40} loading="lazy" />
          <div className="chip-detail-body">
            <div className="chip-detail-name">{open.name}</div>
            <p>{open.instruction}</p>
            {open.tip && <p className="muted">Tip: {open.tip}</p>}
            {open.wikiPath && (
              <WikiLink path={open.wikiPath} className="chip-detail-link">
                <BookOpen size={13} strokeWidth={2} aria-hidden="true" /> Open on wiki
              </WikiLink>
            )}
          </div>
        </div>
      )}
    </>
  )
}
