import { isInventoryStale } from '@shared/inventory.ts'
import type { InventoryEntry, InventoryIndex, ItemLocation } from '@shared/inventory.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { Gw2Character, ItemSlots } from '@main/gw2/gw2-schemas.ts'
import type { InventoryCacheRepository } from '@main/inventory/inventory-cache-repository.ts'
import type { CachedItemDetails, ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'

export interface InventoryService {
  /** Returns the cached index unless it is 15+ minutes old or `force` is set. */
  getIndex: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<InventoryIndex>
}

interface InventoryServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  cache: InventoryCacheRepository
  itemDetails: ItemDetailsRepository
  now?: () => Date
}

interface LocationTally {
  add: (itemId: number, kind: ItemLocation['kind'], character: string | null, count: number) => void
  addSlots: (slots: ItemSlots, kind: ItemLocation['kind']) => void
  addCharacter: (character: Gw2Character) => void
  itemIds: () => number[]
  locations: (itemId: number) => ItemLocation[]
}

/** Accumulates counts per item and per location ("bank", "character:Name", …). */
function createLocationTally(): LocationTally {
  const byItem = new Map<number, Map<string, ItemLocation>>()

  const add: LocationTally['add'] = (itemId, kind, character, count) => {
    if (count <= 0) return
    const locations = byItem.get(itemId) ?? new Map<string, ItemLocation>()
    const key = `${kind}:${character ?? ''}`
    locations.set(key, { kind, character, count: (locations.get(key)?.count ?? 0) + count })
    byItem.set(itemId, locations)
  }

  const addSlots = (slots: ItemSlots, kind: ItemLocation['kind'], character: string | null = null) => {
    for (const slot of slots) if (slot) add(slot.id, kind, character, slot.count)
  }

  return {
    add,
    addSlots: (slots, kind) => addSlots(slots, kind),
    addCharacter: (character) => {
      for (const bag of character.bags ?? []) if (bag) addSlots(bag.inventory, 'character', character.name)
      for (const item of character.equipment) add(item.id, 'equipped', character.name, 1)
    },
    itemIds: () => [...byItem.keys()],
    locations: (itemId) => [...(byItem.get(itemId)?.values() ?? [])].sort((a, b) => b.count - a.count)
  }
}

export function createInventoryService({
  gw2Client,
  getApiKey,
  cache,
  itemDetails,
  now = () => new Date()
}: Readonly<InventoryServiceDeps>): InventoryService {
  // Concurrent searches while a rebuild is running share it instead of hitting the API again.
  const inFlight = new Map<string, Promise<InventoryIndex>>()

  async function resolveDetails(itemIds: readonly number[]): Promise<Map<number, CachedItemDetails>> {
    const known = await itemDetails.findMany(itemIds)
    const missing = itemIds.filter((id) => !known.has(id))
    if (missing.length === 0) return known

    const fetched = new Map(
      (await gw2Client.getItems(missing)).map((item) => [
        item.id,
        { name: item.name, icon: item.icon ?? null, rarity: item.rarity ?? null }
      ])
    )
    await itemDetails.saveMany(fetched)
    return new Map([...known, ...fetched])
  }

  async function build(accountId: string): Promise<InventoryIndex> {
    const apiKey = await getApiKey(accountId)
    const [materials, bank, shared, characters] = await Promise.all([
      gw2Client.getMaterials(apiKey),
      gw2Client.getBank(apiKey),
      gw2Client.getSharedInventory(apiKey),
      gw2Client.getCharacters(apiKey)
    ])

    const tally = createLocationTally()
    for (const stack of materials) tally.add(stack.id, 'materials', null, stack.count)
    tally.addSlots(bank, 'bank')
    tally.addSlots(shared, 'shared')
    for (const character of characters) tally.addCharacter(character)

    const itemIds = tally.itemIds()
    const details = await resolveDetails(itemIds)
    const entries: InventoryEntry[] = itemIds.map((itemId) => {
      const locations = tally.locations(itemId)
      const known = details.get(itemId)
      return {
        itemId,
        name: known?.name ?? `Unknown item #${itemId}`,
        icon: known?.icon ?? null,
        rarity: known?.rarity ?? null,
        total: locations.reduce((sum, location) => sum + location.count, 0),
        locations
      }
    })

    const index = { fetchedAt: now().toISOString(), entries }
    await cache.save(accountId, index)
    return index
  }

  return {
    getIndex: async (accountId, options = {}) => {
      if (!options.force) {
        const cached = await cache.findByAccountId(accountId)
        if (cached && !isInventoryStale(cached.fetchedAt, now())) return cached
      }
      const pending = inFlight.get(accountId)
      if (pending) return pending
      const rebuild = build(accountId).finally(() => inFlight.delete(accountId))
      inFlight.set(accountId, rebuild)
      return rebuild
    }
  }
}
