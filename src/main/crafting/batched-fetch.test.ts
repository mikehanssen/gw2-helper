import { describe, expect, it, vi } from 'vitest'
import { CRAFTING_BATCH_SIZE, fetchInBatches, isTransientGw2Error } from '@main/crafting/batched-fetch.ts'
import { Gw2ApiError, Gw2NetworkError } from '@main/gw2/gw2-client.ts'

const noSleep = async (): Promise<void> => undefined

describe('fetchInBatches', () => {
  it('test_fetchInBatches_splitsIdsIntoBatches', async () => {
    const ids = Array.from({ length: CRAFTING_BATCH_SIZE + 5 }, (_, index) => index)
    const fetchBatch = vi.fn(async (batch: readonly number[]) => [batch.length])

    expect(await fetchInBatches(ids, fetchBatch, noSleep)).toEqual([CRAFTING_BATCH_SIZE, 5])
  })

  it('test_fetchInBatches_timeoutThenSuccess_retriesBatch', async () => {
    const fetchBatch = vi
      .fn<(batch: readonly number[]) => Promise<number[]>>()
      .mockRejectedValueOnce(new Gw2NetworkError())
      .mockResolvedValueOnce([1])

    expect(await fetchInBatches([1], fetchBatch, noSleep)).toEqual([1])
    expect(fetchBatch).toHaveBeenCalledTimes(2)
  })

  it('test_fetchInBatches_permanentError_failsWithoutRetry', async () => {
    const fetchBatch = vi.fn(async (): Promise<number[]> => {
      throw new Gw2ApiError('bad request', 400)
    })

    await expect(fetchInBatches([1], fetchBatch, noSleep)).rejects.toThrow('bad request')
    expect(fetchBatch).toHaveBeenCalledOnce()
  })

  it('test_fetchInBatches_persistentTimeout_givesUpAfterThreeAttempts', async () => {
    const fetchBatch = vi.fn(async (): Promise<number[]> => {
      throw new Gw2NetworkError()
    })

    await expect(fetchInBatches([1], fetchBatch, noSleep)).rejects.toBeInstanceOf(Gw2NetworkError)
    expect(fetchBatch).toHaveBeenCalledTimes(3)
  })

  it('test_isTransientGw2Error_classifiesStatuses', () => {
    expect(isTransientGw2Error(new Gw2ApiError('busy', 503))).toBe(true)
    expect(isTransientGw2Error(new Gw2ApiError('slow down', 429))).toBe(true)
    expect(isTransientGw2Error(new Gw2ApiError('nope', 404))).toBe(false)
    expect(isTransientGw2Error(new Error('other'))).toBe(false)
  })
})
