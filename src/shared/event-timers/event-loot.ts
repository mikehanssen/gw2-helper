import { z } from 'zod'
import type { EventLoot, EventMeta, EventSegment } from '@shared/event-timers/event-schedule.ts'

export const dailyLootSchema = z.object({
  fetchedAt: z.string(),
  /** World boss and Hero's Choice chest IDs looted since daily reset; the two ID sets never overlap. */
  lootedIds: z.array(z.string())
})

export type DailyLoot = z.infer<typeof dailyLootSchema>

export interface LootCount {
  done: number
  total: number
}

export interface DailyLootSummary {
  worldBosses: LootCount
  metaChests: LootCount
}

export function isSegmentLooted(segment: Readonly<EventSegment>, lootedIds: ReadonlySet<string>): boolean {
  return segment.loot !== undefined && lootedIds.has(segment.loot.id)
}

export interface LootReward extends EventLoot {
  /** Boss name for world bosses, map name for meta chests. */
  name: string
}

/** Every distinct reward on the timer, in timer order; a chest shared by two segments of one map is listed once. */
export function lootRewards(metas: readonly EventMeta[]): LootReward[] {
  const seen = new Set<string>()
  const rewards: LootReward[] = []
  for (const meta of metas) {
    for (const segment of Object.values(meta.segments)) {
      if (!segment.loot || seen.has(segment.loot.id)) continue
      seen.add(segment.loot.id)
      rewards.push({ ...segment.loot, name: segment.loot.kind === 'world-boss' ? segment.name : meta.name })
    }
  }
  return rewards
}

function countLooted(rewards: readonly LootReward[], lootedIds: ReadonlySet<string>): LootCount {
  return { done: rewards.filter((reward) => lootedIds.has(reward.id)).length, total: rewards.length }
}

/** Looted / total for the rewards the timer knows; IDs the API reports for unmapped events are ignored. */
export function summarizeDailyLoot(metas: readonly EventMeta[], lootedIds: ReadonlySet<string>): DailyLootSummary {
  const rewards = lootRewards(metas)
  return {
    worldBosses: countLooted(rewards.filter((reward) => reward.kind === 'world-boss'), lootedIds),
    metaChests: countLooted(rewards.filter((reward) => reward.kind === 'map-chest'), lootedIds)
  }
}
