import { withRetry } from '@main/async/with-retry.ts'
import { Gw2ApiError } from '@main/gw2/gw2-client.ts'
import { chunk } from '@shared/collections.ts'

/** Six pages of 200: one round of the client's page pool, so a slow page holds up at most one batch. */
export const CRAFTING_BATCH_SIZE = 1200
const BATCH_ATTEMPTS = 3
const RETRY_DELAY_MS = 2000

/** Timeouts, outages and rate limits are worth retrying; a 4xx answer will not change. */
export function isTransientGw2Error(error: unknown): boolean {
  return error instanceof Gw2ApiError && (error.status === null || error.status === 429 || error.status >= 500)
}

/** Retries a GW2 request on timeouts, outages and rate limits. */
export function withTransientRetry<T>(task: () => Promise<T>, sleep?: (ms: number) => Promise<void>): Promise<T> {
  return withRetry(task, { attempts: BATCH_ATTEMPTS, delayMs: RETRY_DELAY_MS, shouldRetry: isTransientGw2Error, sleep })
}

/**
 * Fetches thousands of IDs batch by batch, retrying a failed batch, so one slow page among ~70 no longer fails the
 * whole first-run download of recipes or item names.
 */
export async function fetchInBatches<T>(
  ids: readonly number[],
  fetchBatch: (batch: readonly number[]) => Promise<T[]>,
  sleep?: (ms: number) => Promise<void>
): Promise<T[]> {
  const results: T[] = []
  for (const batch of chunk(ids, CRAFTING_BATCH_SIZE)) {
    results.push(...(await withTransientRetry(() => fetchBatch(batch), sleep)))
  }
  return results
}
