import { z } from 'zod'

/** Owned amounts keyed by stringified GW2 ID (item, currency, …). */
export const idCountsSchema = z.record(z.string(), z.number().int().nonnegative())

/** The display fields every item row carries. */
export const itemRefSchema = z.object({
  itemId: z.number().int(),
  name: z.string(),
  icon: z.string().nullable(),
  rarity: z.string().nullable()
})
