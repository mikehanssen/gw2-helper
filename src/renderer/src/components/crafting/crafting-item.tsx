import { ItemIcon } from '@renderer/components/wallet/item-icon.tsx'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import type { ItemRef } from '@shared/characters.ts'
import type { CurrencyRef } from '@shared/crafting/types.ts'
import { toWikiPagePath, toWikiUrl } from '@shared/wiki.ts'

/** Icon and rarity-coloured name that opens the item's wiki page. */
export function CraftingItem({ item, count }: Readonly<{ item: ItemRef; count?: number }>) {
  const { open } = useWiki()
  return (
    <button
      type="button"
      className="crafting-item"
      data-rarity={item.rarity ? item.rarity.toLowerCase() : undefined}
      title={`Open ${item.name} on the wiki`}
      onClick={() => open(toWikiUrl(toWikiPagePath(item.name)))}
    >
      {count !== undefined && <span className="crafting-item-count">{count.toLocaleString()}×</span>}
      <ItemIcon icon={item.icon} />
      <span className="crafting-item-name">{item.name}</span>
    </button>
  )
}

export function CraftingCurrency({ currency, count }: Readonly<{ currency: CurrencyRef; count: number }>) {
  return (
    <span className="crafting-item crafting-item--currency">
      <span className="crafting-item-count">{count.toLocaleString()}×</span>
      <ItemIcon icon={currency.icon || null} />
      <span className="crafting-item-name">{currency.name}</span>
    </span>
  )
}
