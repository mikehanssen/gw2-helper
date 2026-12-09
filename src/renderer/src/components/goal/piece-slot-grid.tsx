import { SLOT_LABELS } from '@renderer/components/goal/slot-labels.ts'
import { SegmentedBar } from '@renderer/components/ui/segmented-bar.tsx'
import type { SegmentState } from '@renderer/components/ui/segmented-bar.tsx'
import type { PieceSlot, PieceStatus } from '@shared/legendary/derived/piece-slots.ts'
import type { Slot } from '@shared/legendary/tracker-types.ts'

const STATUS: Readonly<Record<PieceStatus, { label: string; badge: string }>> = {
  'in-armory': { label: 'In armory', badge: 'badge badge--done' },
  ready: { label: 'Ready', badge: 'badge badge--accent' },
  gifts: { label: 'Gifts', badge: 'badge' },
  untracked: { label: 'Skipped', badge: 'badge' }
}

function segments(slot: PieceSlot): SegmentState[] {
  return Array.from({ length: slot.partsTotal }, (_, index) => (index < slot.partsOwned ? 'full' : 'empty'))
}

function subLabel(slot: PieceSlot): string {
  if (slot.status === 'in-armory') return 'Crafted'
  if (slot.status === 'untracked') return 'Not tracked'
  return `${slot.partsOwned} / ${slot.partsTotal} parts`
}

interface PieceSlotGridProps {
  slots: readonly PieceSlot[]
  /** Omit to render the grid without tracking toggles. */
  onTrackedChange?: (slot: Slot, isTracked: boolean) => void
}

export function PieceSlotGrid({ slots, onTrackedChange }: Readonly<PieceSlotGridProps>) {
  // At least one piece stays tracked, otherwise the goal would have nothing to make.
  const isLastTracked = slots.filter((slot) => slot.isTracked).length === 1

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
            <div className="piece-card-foot">
              <span className="piece-card-sub">{subLabel(slot)}</span>
              {onTrackedChange && (
                <label className="piece-card-track">
                  <input
                    type="checkbox"
                    checked={slot.isTracked}
                    disabled={slot.isTracked && isLastTracked}
                    onChange={(event) => onTrackedChange(slot.slot, event.target.checked)}
                    aria-label={`Track ${label}`}
                  />
                  Track
                </label>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}
