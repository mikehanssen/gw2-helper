import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BANK_TAB_SIZE } from '@shared/bank.ts'
import { createBankService } from '@main/bank/bank-service.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { ItemSlots } from '@main/gw2/gw2-schemas.ts'
import { createFileItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { VALID_API_KEY, buildGw2Client } from '@main/test-fixtures.ts'

const NOW = new Date('2026-12-01T12:00:00.000Z')
const ECTO = 19721
const CLOVER = 19675

/** Two full tabs: ecto in the first slot of each, a clover in the last slot of the second. */
function twoTabBank(): ItemSlots {
  const slots: ItemSlots = Array.from({ length: BANK_TAB_SIZE * 2 }, () => null)
  slots[0] = { id: ECTO, count: 250 }
  slots[BANK_TAB_SIZE] = { id: ECTO, count: 50 }
  slots[BANK_TAB_SIZE * 2 - 1] = { id: CLOVER, count: 3 }
  return slots
}

describe('createBankService', () => {
  let directory: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  function buildService(overrides: Partial<Gw2Client> = {}) {
    const getItems = vi.fn(async (ids: readonly number[]) =>
      ids.flatMap((id) =>
        id === ECTO ? [{ id, name: 'Glob of Ectoplasm', icon: 'https://render.guildwars2.com/ecto.png', rarity: 'Exotic' }] : []
      )
    )
    const gw2Client = buildGw2Client({ getBank: async () => twoTabBank(), getItems, ...overrides })
    const getApiKey = vi.fn(async () => VALID_API_KEY)
    const service = createBankService({
      gw2Client,
      getApiKey,
      itemDetails: createFileItemDetailsRepository(join(directory, 'item-details-cache.json')),
      now: () => NOW
    })
    return { service, getApiKey, getItems }
  }

  it('test_getContents_splitsSlotsIntoTabsOfThirty', async () => {
    const { service, getApiKey } = buildService()

    const bank = await service.getContents('a')

    expect(getApiKey).toHaveBeenCalledWith('a')
    expect(bank.fetchedAt).toBe(NOW.toISOString())
    expect(bank.tabs.map((tab) => [tab.number, tab.slots.length])).toEqual([
      [1, BANK_TAB_SIZE],
      [2, BANK_TAB_SIZE]
    ])
    expect(bank.tabs[1]?.slots[0]).toEqual({
      index: BANK_TAB_SIZE,
      item: {
        itemId: ECTO,
        name: 'Glob of Ectoplasm',
        icon: 'https://render.guildwars2.com/ecto.png',
        rarity: 'Exotic',
        count: 50
      }
    })
    expect(bank.tabs[0]?.slots[1]).toEqual({ index: 1, item: null })
  })

  it('test_getContents_unknownItem_getsPlaceholderName', async () => {
    const { service } = buildService()

    const lastSlot = (await service.getContents('a')).tabs[1]?.slots[BANK_TAB_SIZE - 1]

    expect(lastSlot?.item).toEqual({ itemId: CLOVER, name: `Unknown item #${CLOVER}`, icon: null, rarity: null, count: 3 })
  })

  it('test_getContents_itemDetails_requestedOncePerDistinctItem', async () => {
    const { service, getItems } = buildService()

    await service.getContents('a')

    expect(getItems).toHaveBeenCalledWith([ECTO, CLOVER])
  })

  it('test_getContents_emptyBank_returnsNoTabs', async () => {
    const { service } = buildService({ getBank: async () => [] })

    await expect(service.getContents('a')).resolves.toEqual({ fetchedAt: NOW.toISOString(), tabs: [] })
  })

  it('test_getContents_apiFailure_propagates', async () => {
    const { service } = buildService({
      getBank: async () => {
        throw new Error('bank down')
      }
    })

    await expect(service.getContents('a')).rejects.toThrow('bank down')
  })
})
