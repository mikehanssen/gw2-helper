import { z } from 'zod'

/** A cached index older than this is rebuilt on the next search. */
export const INVENTORY_CACHE_TTL_MS = 15 * 60 * 1000

export const LOCATION_KINDS = ['materials', 'bank', 'shared', 'character', 'equipped'] as const

export const itemLocationSchema = z.object({
  kind: z.enum(LOCATION_KINDS),
  /** Character name for character/equipped locations, null otherwise. */
  character: z.string().nullable(),
  count: z.number().int().positive()
})

export const inventoryEntrySchema = z.object({
  itemId: z.number().int(),
  name: z.string(),
  icon: z.string().nullable(),
  rarity: z.string().nullable(),
  total: z.number().int().nonnegative(),
  locations: z.array(itemLocationSchema)
})

export const inventoryIndexSchema = z.object({
  fetchedAt: z.string(),
  entries: z.array(inventoryEntrySchema)
})

export type ItemLocation = z.infer<typeof itemLocationSchema>
export type InventoryEntry = z.infer<typeof inventoryEntrySchema>
export type InventoryIndex = z.infer<typeof inventoryIndexSchema>

export function isInventoryStale(fetchedAt: string, now: Date): boolean {
  return now.getTime() - Date.parse(fetchedAt) >= INVENTORY_CACHE_TTL_MS
}

/** Lower-cases and strips accents so "Énergie" matches "energie". */
export function normalizeSearchText(text: string): string {
  return text.toLocaleLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').trim()
}

/**
 * Case- and accent-insensitive name search; every word of the query must appear. Names starting
 * with the query rank first, then larger stacks. A numeric query also matches the item ID.
 */
export function searchInventory(index: InventoryIndex, query: string, limit: number): InventoryEntry[] {
  const needle = normalizeSearchText(query)
  if (needle === '') return []
  const words = needle.split(/\s+/)
  const asId = /^\d+$/.test(needle) ? Number(needle) : null

  return index.entries
    .map((entry) => {
      const name = normalizeSearchText(entry.name)
      const isMatch = entry.itemId === asId || words.every((word) => name.includes(word))
      const rank = entry.itemId === asId || name === needle ? 0 : name.startsWith(needle) ? 1 : 2
      return { entry, isMatch, rank }
    })
    .filter((candidate) => candidate.isMatch)
    .sort((a, b) => a.rank - b.rank || b.entry.total - a.entry.total || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map((candidate) => candidate.entry)
}
