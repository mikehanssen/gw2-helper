import { formatGold } from '@renderer/lib/format.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { toWikiPagePath, toWikiUrl } from '@shared/wiki.ts'

const CARD_ICON_SIZE = 40
const ICON_TILE_SIZE = 44

export interface ItemTileItem {
  name: string
  icon: string | null
  /** GW2 rarity name (Fine, Exotic, …); colours the tile's border. */
  rarity?: string | null
}

interface ItemTileProps {
  item: ItemTileItem
  /** Omitted for single items such as equipment; 1 is hidden on icon tiles as in game. */
  count?: number
  /** Extra line under the name on card tiles, e.g. bank tab numbers. */
  detail?: string
  /** Dims the tile, e.g. an empty material storage slot. */
  isEmpty?: boolean
  /** `card` shows the name under the icon; `icon` is a compact in-game style square. */
  variant?: 'card' | 'icon'
  /** Overrides the hover text; defaults to the name and count. */
  title?: string
  /** What the whole stack is worth in copper; shown on card tiles and in the hover text of icon tiles. */
  worth?: number
}

function rarityAttribute(rarity: string | null | undefined): string | undefined {
  return rarity ? rarity.toLowerCase() : undefined
}

/** One item that opens its wiki page when clicked. Renders the `<li>` so grids stay a plain list. */
export function ItemTile({
  item,
  count,
  detail,
  isEmpty = false,
  variant = 'card',
  title,
  worth
}: Readonly<ItemTileProps>) {
  const { open } = useWiki()
  const countLabel = count?.toLocaleString()
  const worthLabel = worth === undefined ? undefined : formatGold(worth)
  const summary = countLabel === undefined ? item.name : `${item.name}: ${countLabel}`
  const worthSuffix = worthLabel === undefined ? '' : `, worth ${worthLabel}`
  const hoverText = title ?? `${detail ? `${summary} (${detail})` : summary}${worthSuffix}`
  const ariaLabel = `${item.name}${countLabel === undefined ? '' : `, ${countLabel}`}${detail ? ` in ${detail}` : ''}${worthSuffix}. Open on the wiki`
  const onClick = () => open(toWikiUrl(toWikiPagePath(item.name)))

  if (variant === 'icon') {
    return (
      <li>
        <button
          type="button"
          className="item-icon-tile"
          data-rarity={rarityAttribute(item.rarity)}
          title={hoverText}
          aria-label={ariaLabel}
          onClick={onClick}
        >
          {item.icon ? (
            <img src={item.icon} alt="" width={ICON_TILE_SIZE} height={ICON_TILE_SIZE} loading="lazy" />
          ) : (
            <span className="item-icon-tile-placeholder" aria-hidden="true" />
          )}
          {count !== undefined && count > 1 && <span className="item-icon-tile-count">{countLabel}</span>}
        </button>
      </li>
    )
  }

  return (
    <li>
      <button
        type="button"
        className={isEmpty ? 'material-tile material-tile--empty' : 'material-tile'}
        data-rarity={rarityAttribute(item.rarity)}
        title={hoverText}
        aria-label={ariaLabel}
        onClick={onClick}
      >
        {item.icon ? (
          <img
            src={item.icon}
            alt=""
            width={CARD_ICON_SIZE}
            height={CARD_ICON_SIZE}
            loading="lazy"
            className="material-tile-icon"
          />
        ) : (
          <span className="material-tile-icon" aria-hidden="true" />
        )}
        {countLabel !== undefined && <span className="material-tile-count">{countLabel}</span>}
        <span className="material-tile-name">{item.name}</span>
        {detail && <span className="bank-tile-detail">{detail}</span>}
        {worthLabel !== undefined && <span className="material-tile-worth">{worthLabel}</span>}
      </button>
    </li>
  )
}
