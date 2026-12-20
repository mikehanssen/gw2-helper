import { z } from 'zod'
import { addSignedCounts, signedCountsSchema } from '@shared/item-session.ts'
import { coinHoldingsSchema } from '@shared/trading-post.ts'

/** The API refreshes wallets and inventories about every five minutes, so snapshots more often add nothing. */
export const CHECKPOINT_INTERVAL_MS = 5 * 60 * 1000
/** A day at one snapshot per five minutes; longer sessions merge older snapshots pairwise. */
export const MAX_SESSION_CHECKPOINTS = 288

/** The session's state at one moment, stored as the change since the snapshot before it to keep the file small. */
export const sessionCheckpointSchema = z.object({
  at: z.string(),
  coin: coinHoldingsSchema,
  /** Currency balance changes since the previous snapshot; empty for the first one. */
  currencyDeltas: signedCountsSchema,
  /** Net item count changes since the previous snapshot over bags, storage and Trading Post; null when untracked. */
  itemDeltas: signedCountsSchema.nullable()
})

export type SessionCheckpoint = z.infer<typeof sessionCheckpointSchema>

function mergeCheckpoints(earlier: Readonly<SessionCheckpoint>, later: Readonly<SessionCheckpoint>): SessionCheckpoint {
  return {
    ...later,
    currencyDeltas: addSignedCounts(earlier.currencyDeltas, later.currencyDeltas),
    itemDeltas:
      earlier.itemDeltas && later.itemDeltas ? addSignedCounts(earlier.itemDeltas, later.itemDeltas) : later.itemDeltas
  }
}

/**
 * Adds a snapshot. Past `max`, every second snapshot after the first is folded into the next one, so the totals stay
 * exact and only the time resolution drops.
 */
export function appendCheckpoint(
  checkpoints: readonly SessionCheckpoint[],
  checkpoint: Readonly<SessionCheckpoint>,
  max: number = MAX_SESSION_CHECKPOINTS
): SessionCheckpoint[] {
  const next = [...checkpoints, checkpoint]
  if (next.length <= max) return next
  const [first, ...rest] = next
  if (!first) return next
  const thinned: SessionCheckpoint[] = [first]
  for (let index = 0; index < rest.length; index += 2) {
    const current = rest[index]
    const following = rest[index + 1]
    if (!current) continue
    thinned.push(following ? mergeCheckpoints(current, following) : current)
  }
  return thinned
}
