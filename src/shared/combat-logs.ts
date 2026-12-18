import { z } from 'zod'

export const DPS_REPORT_ORIGIN = 'https://dps.report'
export const COMBAT_LOG_EXTENSIONS: readonly string[] = ['.evtc', '.zevtc', '.evtc.zip']

export function isCombatLogFile(fileName: string): boolean {
  const lower = fileName.toLowerCase()
  return COMBAT_LOG_EXTENSIONS.some((extension) => lower.endsWith(extension))
}

export const dpsReportUploadSchema = z.object({
  /** dps.report's upload ID, used for getJson. */
  id: z.string(),
  permalink: z.string(),
  bossName: z.string(),
  bossId: z.number().int(),
  isCm: z.boolean(),
  isSuccess: z.boolean(),
  durationMs: z.number().nonnegative(),
  uploadedAt: z.string()
})

export type DpsReportUpload = z.infer<typeof dpsReportUploadSchema>

export type UploadStatus =
  | { status: 'idle' }
  | { status: 'queued' }
  | { status: 'uploading' }
  | { status: 'error'; message: string }

export interface CombatLogFile {
  path: string
  fileName: string
  /** arcdps files logs per boss in folders named after the target. */
  bossFolder: string
  sizeBytes: number
  /** File modification time (ISO); arcdps writes the file when the encounter ends. */
  recordedAt: string
  upload: DpsReportUpload | null
  uploadStatus: UploadStatus
}

export interface CombatLogSettings {
  /** Upload new logs as soon as arcdps finishes writing them. */
  autoUpload: boolean
  /** Ask dps.report to hide account and character names. */
  anonymous: boolean
}

export const DEFAULT_COMBAT_LOG_SETTINGS: CombatLogSettings = { autoUpload: false, anonymous: false }

export interface CombatLogList {
  /** Null when no log folder could be resolved (no GW2 folder, no arcdps). */
  logDir: string | null
  logs: CombatLogFile[]
  /** More files exist than are listed. */
  isTruncated: boolean
  settings: CombatLogSettings
}

export const BOON_KEYS = ['might', 'fury', 'quickness', 'alacrity', 'protection', 'stability'] as const
export type BoonKey = (typeof BOON_KEYS)[number]

export const BOON_LABELS: Readonly<Record<BoonKey, string>> = {
  might: 'Might',
  fury: 'Fury',
  quickness: 'Quickness',
  alacrity: 'Alacrity',
  protection: 'Protection',
  stability: 'Stability'
}

/** Might and stability stack: their value is average stacks, every other boon is uptime in percent. */
export const STACKING_BOONS: ReadonlySet<BoonKey> = new Set(['might', 'stability'])

const boonValuesSchema = z.object(
  Object.fromEntries(BOON_KEYS.map((key) => [key, z.number().nullable()])) as Record<
    BoonKey,
    z.ZodNullable<z.ZodNumber>
  >
)

export const encounterPlayerSchema = z.object({
  name: z.string(),
  account: z.string(),
  profession: z.string(),
  group: z.number().int(),
  targetDps: z.number(),
  allDps: z.number(),
  targetDamage: z.number(),
  downs: z.number().int(),
  deaths: z.number().int(),
  boons: boonValuesSchema
})

export const encounterSummarySchema = z.object({
  uploadId: z.string(),
  permalink: z.string(),
  bossName: z.string(),
  isCm: z.boolean(),
  isSuccess: z.boolean(),
  durationMs: z.number().nonnegative(),
  /** When the encounter started (ISO), if EI reports it. */
  startedAt: z.string().nullable(),
  recordedBy: z.string().nullable(),
  eliteInsightsVersion: z.string().nullable(),
  squadDps: z.number(),
  players: z.array(encounterPlayerSchema)
})

export type EncounterPlayer = z.infer<typeof encounterPlayerSchema>
export type EncounterSummary = z.infer<typeof encounterSummarySchema>

/** The ID is dps.report's own; it only ever becomes a query parameter, never a path. */
export const uploadIdSchema = z.string().min(1).max(200).regex(/^[A-Za-z0-9_-]+$/)
