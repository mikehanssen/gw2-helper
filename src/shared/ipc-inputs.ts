import { z } from 'zod'

const MAX_ACCOUNT_ID_LENGTH = 100
/** In-game names are at most 19 characters; the margin allows for multi-byte characters. */
const MAX_CHARACTER_NAME_LENGTH = 64

export const accountIdInputSchema = z.string().min(1).max(MAX_ACCOUNT_ID_LENGTH)

export const characterNameInputSchema = z.string().trim().min(1).max(MAX_CHARACTER_NAME_LENGTH)

/** Account-scoped reads; `force` bypasses the main-process cache. */
export const accountReadInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })

export type AccountReadInput = z.infer<typeof accountReadInputSchema>
