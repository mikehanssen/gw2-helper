import { z } from 'zod'
import { historyEntrySchema } from '@shared/legendary/eta/rates.ts'
import { collectTrackedIds, trackingKeyOf } from '@shared/legendary/goals.ts'
import type { HistoryEntry } from '@shared/legendary/eta/rates.ts'
import type { ProgressSnapshot } from '@shared/legendary/tracker-types.ts'
import { createJsonFileStore } from '@main/storage/json-file-store.ts'

const STORE_VERSION = 1
/** Rates use the last 28 days; the extra margin covers gaps when the app isn't opened daily. */
const MAX_ENTRIES_PER_ACCOUNT = 60

const storeFileSchema = z.object({
  version: z.literal(STORE_VERSION),
  accounts: z.record(z.string(), z.array(historyEntrySchema))
})

type StoreFile = z.infer<typeof storeFileSchema>

export interface ProgressHistoryRepository {
  /** Stores the snapshot as that UTC day's entry, replacing an earlier sync from the same day. */
  record: (accountId: string, snapshot: ProgressSnapshot) => Promise<void>
  findByAccountId: (accountId: string) => Promise<HistoryEntry[]>
  delete: (accountId: string) => Promise<void>
}

function toEntry(snapshot: ProgressSnapshot, trackingKey: string): HistoryEntry {
  return { date: snapshot.fetchedAt.slice(0, 10), items: snapshot.items, currencies: snapshot.currencies, trackingKey }
}

/** `trackingKey` identifies the tracked-ID set the snapshots were reduced to; it must match the progress service's. */
export function createFileProgressHistoryRepository(
  filePath: string,
  trackingKey: string = trackingKeyOf(collectTrackedIds())
): ProgressHistoryRepository {
  const store = createJsonFileStore<StoreFile>({
    filePath,
    schema: storeFileSchema,
    emptyValue: { version: STORE_VERSION, accounts: {} },
    label: 'Progress history store'
  })

  return {
    record: (accountId, snapshot) =>
      store.exclusive(async (file, save) => {
        const entry = toEntry(snapshot, trackingKey)
        const others = (file.accounts[accountId] ?? []).filter((existing) => existing.date !== entry.date)
        const entries = [...others, entry]
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-MAX_ENTRIES_PER_ACCOUNT)
        await save({ ...file, accounts: { ...file.accounts, [accountId]: entries } })
      }),

    findByAccountId: (accountId) => store.exclusive(async (file) => [...(file.accounts[accountId] ?? [])]),

    delete: (accountId) =>
      store.exclusive(async (file, save) => {
        if (!(accountId in file.accounts)) return
        const { [accountId]: _removed, ...remaining } = file.accounts
        await save({ ...file, accounts: remaining })
      })
  }
}
