import { z } from 'zod'

export const WIZARDS_VAULT_PERIODS = ['daily', 'weekly', 'special'] as const
export type WizardsVaultPeriodId = (typeof WIZARDS_VAULT_PERIODS)[number]

export const wizardsVaultObjectiveSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  /** "PvE", "PvP" or "WvW". */
  track: z.string(),
  acclaim: z.number().int().nonnegative(),
  progressCurrent: z.number().int().nonnegative(),
  progressComplete: z.number().int().nonnegative(),
  isClaimed: z.boolean()
})

/** The meta reward for finishing enough daily or weekly objectives. */
export const wizardsVaultMetaSchema = z.object({
  progressCurrent: z.number().int().nonnegative(),
  progressComplete: z.number().int().nonnegative(),
  rewardAcclaim: z.number().int().nonnegative(),
  isClaimed: z.boolean()
})

export const wizardsVaultPeriodSchema = z.object({
  /** Null for special objectives, which have no meta reward. */
  meta: wizardsVaultMetaSchema.nullable(),
  objectives: z.array(wizardsVaultObjectiveSchema)
})

export const wizardsVaultOverviewSchema = z.object({
  fetchedAt: z.string(),
  daily: wizardsVaultPeriodSchema,
  weekly: wizardsVaultPeriodSchema,
  special: wizardsVaultPeriodSchema
})

export type WizardsVaultObjective = z.infer<typeof wizardsVaultObjectiveSchema>
export type WizardsVaultMeta = z.infer<typeof wizardsVaultMetaSchema>
export type WizardsVaultPeriod = z.infer<typeof wizardsVaultPeriodSchema>
export type WizardsVaultOverview = z.infer<typeof wizardsVaultOverviewSchema>

export interface WizardsVaultSummary {
  completed: number
  total: number
  /** Acclaim from objectives already completed, claimed or not. */
  acclaimEarned: number
  acclaimAvailable: number
}

export function isObjectiveComplete(objective: Readonly<WizardsVaultObjective>): boolean {
  return objective.isClaimed || objective.progressCurrent >= objective.progressComplete
}

export function summarizePeriod(period: Readonly<WizardsVaultPeriod>): WizardsVaultSummary {
  const completed = period.objectives.filter(isObjectiveComplete)
  return {
    completed: completed.length,
    total: period.objectives.length,
    acclaimEarned: completed.reduce((sum, objective) => sum + objective.acclaim, 0),
    acclaimAvailable: period.objectives.reduce((sum, objective) => sum + objective.acclaim, 0)
  }
}
