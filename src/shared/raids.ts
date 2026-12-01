import { z } from 'zod'

/** Words kept lower case in names built from API IDs ("river_of_souls" → "River of Souls"). */
const MINOR_WORDS: ReadonlySet<string> = new Set(['a', 'an', 'and', 'in', 'of', 'the'])

const raidEncounterSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Bosses count towards the weekly total; checkpoints (Spirit Woods, Escort, …) are shown but not counted. */
  isBoss: z.boolean(),
  isDone: z.boolean()
})

export const weeklyRaidsSchema = z.object({
  fetchedAt: z.string(),
  /** Every raid wing in release order, numbered W1, W2, … */
  wings: z.array(
    z.object({ id: z.string(), name: z.string(), number: z.number().int(), encounters: z.array(raidEncounterSchema) })
  )
})

export type WeeklyRaids = z.infer<typeof weeklyRaidsSchema>
export type WeeklyRaidWings = WeeklyRaids['wings']

/** Shape of /v2/raids: raids hold wings, wings hold events, in release order. */
export interface RaidDefinition {
  id: string
  wings: ReadonlyArray<{ id: string; events: ReadonlyArray<{ id: string; type: string }> }>
}

/** The API only has snake_case IDs, no display names. */
export function raidIdToName(id: string): string {
  return id
    .split('_')
    .filter((word) => word.length > 0)
    .map((word, index) =>
      index > 0 && MINOR_WORDS.has(word) ? word : `${word.charAt(0).toUpperCase()}${word.slice(1)}`
    )
    .join(' ')
}

/** Flattens raids into numbered wings and marks the encounters cleared since weekly reset. */
export function buildRaidWings(raids: readonly RaidDefinition[], clearedIds: ReadonlySet<string>): WeeklyRaidWings {
  return raids
    .flatMap((raid) => raid.wings)
    .map((wing, index) => ({
      id: wing.id,
      name: raidIdToName(wing.id),
      number: index + 1,
      encounters: wing.events.map((event) => ({
        id: event.id,
        name: raidIdToName(event.id),
        isBoss: event.type === 'Boss',
        isDone: clearedIds.has(event.id)
      }))
    }))
}

export function countRaidBosses(wings: WeeklyRaidWings): { done: number; total: number } {
  const bosses = wings.flatMap((wing) => wing.encounters).filter((encounter) => encounter.isBoss)
  return { done: bosses.filter((boss) => boss.isDone).length, total: bosses.length }
}
