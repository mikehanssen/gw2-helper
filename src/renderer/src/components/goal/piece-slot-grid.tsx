import { SLOT_LABELS } from '@renderer/components/goal/slot-labels.ts'
import { SegmentedBar } from '@renderer/components/ui/segmented-bar.tsx'
import type { SegmentState } from '@renderer/components/ui/segmented-bar.tsx'
import type { PieceSlot, PieceStatus } from '@shared/legendary/derived/piece-slots.ts'

const STATUS: Readonly<Record<PieceStatus, { label: string; badge: string }>> = {
  'in-armory': { label: 'In armory', badge: 'badge badge--done' },
  ready: { label: 'Ready', badge: 'badge badge--accent' },
  gifts: { label: 'Gifts', badge: 'badge' }
}

function segments(slot: PieceSlot): SegmentState[] {
  return Array.from({ length: slot.partsTotal }, (_, index) => (index < slot.partsOwned ? 'full' : 'empty'))
}

export function PieceSlotGrid({ slots }: Readonly<{ slots: readonly PieceSlot[] }>) {
  return (
    <section className="piece-grid" aria-label="Pieces">
      {slots.map((slot) => {
        const label = SLOT_LABELS[slot.slot]
        return (
          <div key={slot.slot} className={`piece-card piece-card--${slot.status}`}>
            <div className="piece-card-head">
              <span className="piece-card-name">{label}</span>
              <span className={STATUS[slot.status].badge}>{STATUS[slot.status].label}</span>
            </div>
            <SegmentedBar segments={segments(slot)} label={`${label}: ${slot.partsOwned} of ${slot.partsTotal} parts`} />
            <span className="piece-card-sub">
              {slot.status === 'in-armory' ? 'Crafted' : `${slot.partsOwned} / ${slot.partsTotal} parts`}
            </span>
          </div>
        )
      })}
    </section>
  )
}
