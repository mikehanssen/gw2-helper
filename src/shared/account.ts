import { z } from 'zod'

/** Account data that is safe to expose to the renderer — never contains the API key. */
export const accountSummarySchema = z.object({
  /** GW2 account GUID — stable across key rotations, used to dedupe accounts. */
  id: z.string().min(1),
  name: z.string().min(1),
  world: z.number().int(),
  access: z.array(z.string()),
  created: z.string(),
  tokenName: z.string(),
  permissions: z.array(z.string()),
  addedAt: z.string(),
  lastUsedAt: z.string().nullable()
})

export type AccountSummary = z.infer<typeof accountSummarySchema>
