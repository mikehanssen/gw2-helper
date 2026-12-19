import { describe, expect, it, vi } from 'vitest'
import { createItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'
import type { CachedItemDetails, ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { buildGw2Client } from '@main/test-fixtures.ts'

const LEGACY: CachedItemDetails = { name: 'Old Sword', icon: null, rarity: 'Rare' }

function buildRepository(initial: ReadonlyMap<number, CachedItemDetails>): ItemDetailsRepository & { saved: Map<number, CachedItemDetails> } {
  const saved = new Map(initial)
  return {
    saved,
    findMany: async (ids) => new Map(ids.flatMap((id) => (saved.has(id) ? [[id, saved.get(id) as CachedItemDetails] as const] : []))),
    saveMany: async (details) => {
      for (const [id, value] of details) saved.set(id, value)
    }
  }
}

describe('createItemDetailsResolver', () => {
  const getItems = vi.fn(async (ids: readonly number[]) =>
    ids.map((id) => ({ id, name: 'Sword', rarity: 'Rare', type: 'Weapon', flags: ['NoSalvage'], vendor_value: 66, details: { type: 'Sword' } }))
  )

  it('test_resolve_newItem_storesClassificationFields', async () => {
    const repository = buildRepository(new Map())

    const details = await createItemDetailsResolver(buildGw2Client({ getItems }), repository)([1])

    expect(details.get(1)).toEqual({
      name: 'Sword',
      icon: null,
      rarity: 'Rare',
      type: 'Weapon',
      flags: ['NoSalvage'],
      vendorValue: 66,
      detailsType: 'Sword'
    })
    expect(repository.saved.get(1)?.flags).toEqual(['NoSalvage'])
  })

  it('test_resolve_legacyEntryWithoutRequirement_servedFromCache', async () => {
    getItems.mockClear()
    const resolve = createItemDetailsResolver(buildGw2Client({ getItems }), buildRepository(new Map([[1, LEGACY]])))

    await expect(resolve([1])).resolves.toEqual(new Map([[1, LEGACY]]))
    expect(getItems).not.toHaveBeenCalled()
  })

  it('test_resolve_legacyEntryRequiringClassification_refetches', async () => {
    getItems.mockClear()
    const resolve = createItemDetailsResolver(buildGw2Client({ getItems }), buildRepository(new Map([[1, LEGACY]])))

    const details = await resolve([1], { requireClassification: true })

    expect(getItems).toHaveBeenCalledWith([1])
    expect(details.get(1)?.type).toBe('Weapon')
  })
})
