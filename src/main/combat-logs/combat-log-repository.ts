import { z } from 'zod'
import { dpsReportUploadSchema, encounterSummarySchema } from '@shared/combat-logs.ts'
import type { DpsReportUpload, EncounterSummary } from '@shared/combat-logs.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1
/** Oldest entries are dropped beyond these caps so the file stays small. */
const MAX_UPLOADS = 2000
const MAX_SUMMARIES = 100

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  /** Keyed by `fileKey()`; insertion order is upload order. */
  uploads: z.record(z.string(), dpsReportUploadSchema),
  /** Keyed by dps.report upload ID; insertion order is fetch order. */
  summaries: z.record(z.string(), encounterSummarySchema)
})

type StoreFile = z.infer<typeof storeFileSchema>

/** Identifies one log file version; a rewritten file uploads again. */
export function fileKey(file: Readonly<{ path: string; sizeBytes: number; modifiedMs: number }>): string {
  return `${file.path}|${file.sizeBytes}|${Math.trunc(file.modifiedMs)}`
}

function keepNewest<T>(record: Readonly<Record<string, T>>, max: number): Record<string, T> {
  const entries = Object.entries(record)
  return Object.fromEntries(entries.slice(Math.max(0, entries.length - max)))
}

/** App-wide history of dps.report uploads and cached report summaries. */
export interface CombatLogRepository {
  findUploads: () => Promise<Readonly<Record<string, DpsReportUpload>>>
  findUploadById: (uploadId: string) => Promise<DpsReportUpload | null>
  recordUpload: (key: string, upload: DpsReportUpload) => Promise<void>
  findSummary: (uploadId: string) => Promise<EncounterSummary | null>
  saveSummary: (summary: EncounterSummary) => Promise<void>
}

export function createFileCombatLogRepository(filePath: string): CombatLogRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, uploads: {}, summaries: {} },
    label: 'Combat log store'
  })

  return {
    findUploads: () => store.exclusive(async (file) => file.uploads),

    findUploadById: (uploadId) =>
      store.exclusive(async (file) => Object.values(file.uploads).find((upload) => upload.id === uploadId) ?? null),

    recordUpload: (key, upload) =>
      store.exclusive(async (file, save) => {
        const { [key]: _previous, ...rest } = file.uploads
        await save({ ...file, uploads: keepNewest({ ...rest, [key]: upload }, MAX_UPLOADS) })
      }),

    findSummary: (uploadId) => store.exclusive(async (file) => file.summaries[uploadId] ?? null),

    saveSummary: (summary) =>
      store.exclusive(async (file, save) => {
        const { [summary.uploadId]: _previous, ...rest } = file.summaries
        await save({ ...file, summaries: keepNewest({ ...rest, [summary.uploadId]: summary }, MAX_SUMMARIES) })
      })
  }
}
