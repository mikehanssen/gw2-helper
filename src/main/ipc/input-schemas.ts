import { z } from 'zod'

const MAX_ACCOUNT_ID_LENGTH = 100

export const accountIdInputSchema = z.string().min(1).max(MAX_ACCOUNT_ID_LENGTH)
