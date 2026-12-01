import { BANK_TAB_SIZE } from '@shared/bank.ts'
import type { BankContents, BankTab } from '@shared/bank.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { ItemSlots } from '@main/gw2/gw2-schemas.ts'
import type { CachedItemDetails, ItemDetailsRepository } from '@main/inventory/item-details-repository.ts'
import { createItemDetailsResolver } from '@main/inventory/item-details-resolver.ts'

export interface BankService {
  /** Always fetches the account's current bank; item details come from the shared cache. */
  getContents: (accountId: string) => Promise<BankContents>
}

interface BankServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  itemDetails: ItemDetailsRepository
  now?: () => Date
}

function splitIntoTabs(slots: ItemSlots, details: ReadonlyMap<number, CachedItemDetails>): BankTab[] {
  const tabCount = Math.ceil(slots.length / BANK_TAB_SIZE)
  return Array.from({ length: tabCount }, (_, tabIndex) => ({
    number: tabIndex + 1,
    slots: slots.slice(tabIndex * BANK_TAB_SIZE, (tabIndex + 1) * BANK_TAB_SIZE).map((stack, offset) => {
      const info = stack ? details.get(stack.id) : undefined
      return {
        index: tabIndex * BANK_TAB_SIZE + offset,
        item: stack
          ? {
              itemId: stack.id,
              name: info?.name ?? `Unknown item #${stack.id}`,
              icon: info?.icon ?? null,
              rarity: info?.rarity ?? null,
              count: stack.count
            }
          : null
      }
    })
  }))
}

export function createBankService({
  gw2Client,
  getApiKey,
  itemDetails,
  now = () => new Date()
}: Readonly<BankServiceDeps>): BankService {
  const resolveDetails = createItemDetailsResolver(gw2Client, itemDetails)

  return {
    getContents: async (accountId) => {
      const slots = await gw2Client.getBank(await getApiKey(accountId))
      const itemIds = [...new Set(slots.flatMap((stack) => (stack ? [stack.id] : [])))]
      const details = await resolveDetails(itemIds)
      return { fetchedAt: now().toISOString(), tabs: splitIntoTabs(slots, details) }
    }
  }
}
