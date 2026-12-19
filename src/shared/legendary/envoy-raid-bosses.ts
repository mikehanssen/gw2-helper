import { ACHIEVEMENT } from '@shared/legendary/gw2-ids.ts'
import type { ProgressSnapshot } from '@shared/legendary/tracker-types.ts'
import { achievementEntry } from '@shared/legendary/snapshot-access.ts'

/**
 * Raid encounters that hold an Envoy Armor I or II collection objective. `encounterId` is the event ID
 * from /v2/raids; `bits` index into the collection achievement (see envoy-collections.ts).
 */
export interface EnvoyRaidBoss {
  encounterId: string
  wing: number
  name: string
  collection: 'envoy-i' | 'envoy-ii'
  bits: readonly number[]
  objective: string
}

export const ENVOY_RAID_BOSSES: readonly EnvoyRaidBoss[] = [
  {
    encounterId: 'vale_guardian',
    wing: 1,
    name: 'Vale Guardian',
    collection: 'envoy-i',
    bits: [0, 2],
    objective: 'Use a Living Crystal on the pillars after the kill; loot the Energy Crystal.'
  },
  {
    encounterId: 'spirit_woods',
    wing: 1,
    name: 'Spirit Woods',
    collection: 'envoy-i',
    bits: [1, 4],
    objective: 'Use a Soul Mirror on the lit sconce at the exit; collect Ectoplasmic Residue.'
  },
  {
    encounterId: 'gorseval',
    wing: 1,
    name: 'Gorseval',
    collection: 'envoy-i',
    bits: [3],
    objective: 'Collect Spirit Threads.'
  },
  {
    encounterId: 'sabetha',
    wing: 1,
    name: 'Sabetha',
    collection: 'envoy-i',
    bits: [5],
    objective: 'Flame Core from her chest.'
  },
  {
    encounterId: 'matthias',
    wing: 2,
    name: 'Matthias',
    collection: 'envoy-i',
    bits: [11],
    objective: 'Bloodstone Fragment from his chest.'
  },
  {
    encounterId: 'keep_construct',
    wing: 3,
    name: 'Keep Construct',
    collection: 'envoy-i',
    bits: [13, 15],
    objective: 'Stone Soul after the kill; Spirit Strings from the coffer with Itzel Spirit Poison active.'
  },
  {
    encounterId: 'twisted_castle',
    wing: 3,
    name: 'Twisted Castle',
    collection: 'envoy-i',
    bits: [14, 16],
    objective: 'Capture tormented energy with Polished Aurillium; pick up Bloodstone-Infused Ectoplasm.'
  },
  {
    encounterId: 'xera',
    wing: 3,
    name: 'Xera',
    collection: 'envoy-i',
    bits: [17],
    objective: 'White Mantle Ritual Goblet from her chest.'
  },
  {
    encounterId: 'cairn',
    wing: 4,
    name: 'Cairn',
    collection: 'envoy-ii',
    bits: [9],
    objective: 'Heart active, never hit by Spatial Manipulation.'
  },
  {
    encounterId: 'mursaat_overseer',
    wing: 4,
    name: 'Mursaat Overseer',
    collection: 'envoy-ii',
    bits: [10],
    objective: 'Heart active, survive while protected by the Recreation Sector defenses.'
  },
  {
    encounterId: 'samarog',
    wing: 4,
    name: 'Samarog',
    collection: 'envoy-ii',
    bits: [11],
    objective: 'Heart active, absorb energy from Rigom.'
  },
  {
    encounterId: 'deimos',
    wing: 4,
    name: 'Deimos',
    collection: 'envoy-ii',
    bits: [12],
    objective: 'Heart active, attack Deimos yourself until he dies.'
  }
]

const ACHIEVEMENT_BY_COLLECTION: Readonly<Record<EnvoyRaidBoss['collection'], number>> = {
  'envoy-i': ACHIEVEMENT.envoyArmorI,
  'envoy-ii': ACHIEVEMENT.envoyArmorII
}

/**
 * `cleared-this-week`: objective missing but the boss is already killed, so the next try is after weekly reset.
 * `locked`: Envoy Armor II objectives before Envoy Armor I is finished.
 */
export type EnvoyRaidBossStatus = 'done' | 'to-do' | 'cleared-this-week' | 'locked'

export interface EnvoyRaidBossRow {
  boss: EnvoyRaidBoss
  status: EnvoyRaidBossStatus
}

function isCollectionDone(snapshot: ProgressSnapshot, collection: EnvoyRaidBoss['collection']): boolean {
  return achievementEntry(snapshot, ACHIEVEMENT_BY_COLLECTION[collection])?.done === true
}

function isObjectiveDone(snapshot: ProgressSnapshot, boss: EnvoyRaidBoss): boolean {
  const entry = achievementEntry(snapshot, ACHIEVEMENT_BY_COLLECTION[boss.collection])
  if (!entry) return false
  const bits = new Set(entry.bits)
  return entry.done || boss.bits.every((bit) => bits.has(bit))
}

function bossStatus(snapshot: ProgressSnapshot, boss: EnvoyRaidBoss, clearedIds: ReadonlySet<string>): EnvoyRaidBossStatus {
  if (isObjectiveDone(snapshot, boss)) return 'done'
  if (boss.collection === 'envoy-ii' && !isCollectionDone(snapshot, 'envoy-i')) return 'locked'
  return clearedIds.has(boss.encounterId) ? 'cleared-this-week' : 'to-do'
}

/** One row per objective boss. `clearedIds` are the encounters killed since weekly reset (empty if unknown). */
export function envoyRaidBossRows(snapshot: ProgressSnapshot, clearedIds: ReadonlySet<string>): EnvoyRaidBossRow[] {
  return ENVOY_RAID_BOSSES.map((boss) => ({ boss, status: bossStatus(snapshot, boss, clearedIds) }))
}
