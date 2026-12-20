import { COPPER_PER_GOLD } from '@shared/wallet.ts'

const COPPER_PER_SILVER = 100

/** Gold, silver and copper with in-game colours; leading zero units are hidden, as in game. */
export function Coins({ copper, className }: Readonly<{ copper: number; className?: string }>) {
  const rounded = Math.max(0, Math.round(copper))
  const gold = Math.floor(rounded / COPPER_PER_GOLD)
  const silver = Math.floor((rounded % COPPER_PER_GOLD) / COPPER_PER_SILVER)
  const rest = rounded % COPPER_PER_SILVER
  const label = `${gold > 0 ? `${gold} gold ` : ''}${gold > 0 || silver > 0 ? `${silver} silver ` : ''}${rest} copper`
  return (
    <span className={className ? `coins ${className}` : 'coins'} aria-label={label}>
      {gold > 0 && <span className="coins-gold">{gold.toLocaleString()}g</span>}
      {(gold > 0 || silver > 0) && <span className="coins-silver">{silver}s</span>}
      <span className="coins-copper">{rest}c</span>
    </span>
  )
}
