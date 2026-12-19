import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { ItemValues } from '@shared/loot-value.ts'
import { registerPriceHandlers } from '@main/ipc/register-price-handlers.ts'
import type { ItemValueLoader } from '@main/prices/item-value-loader.ts'
import { ipcHandlers as handlers } from '@main/test-ipc.ts'

vi.mock('electron', async () => (await import('@main/test-ipc.ts')).electronMock)

const VALUES: ItemValues = { '19721': { buy: 2000, sell: 2100, vendorValue: 8, flags: [] } }

describe('registerPriceHandlers', () => {
  let loadItemValues: ReturnType<typeof vi.fn<ItemValueLoader>>
  let isTrusted: boolean

  beforeEach(() => {
    handlers.clear()
    loadItemValues = vi.fn<ItemValueLoader>(async () => VALUES)
    isTrusted = true
    registerPriceHandlers(loadItemValues, () => isTrusted)
  })

  function invoke(input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(IPC_CHANNELS.pricesItemValues)
    if (!handler) throw new Error('No price handler registered')
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_getItemValues_validIds_returnsValuesForDistinctIds', async () => {
    await expect(invoke([19721, 19721, 24])).resolves.toEqual({ success: true, data: VALUES, error: null })
    expect(loadItemValues).toHaveBeenCalledWith([19721, 24])
  })

  it.each([['not an array'], [[0]], [[1.5]], [Array.from({ length: 2001 }, (_, index) => index + 1)]])(
    'test_getItemValues_invalidInput_failsWithoutLoading %#',
    async (input) => {
      await expect(invoke(input)).resolves.toMatchObject({ success: false })
      expect(loadItemValues).not.toHaveBeenCalled()
    }
  )

  it('test_getItemValues_untrustedSender_isRejected', async () => {
    isTrusted = false

    await expect(invoke([1])).resolves.toMatchObject({ success: false })
    expect(loadItemValues).not.toHaveBeenCalled()
  })
})
