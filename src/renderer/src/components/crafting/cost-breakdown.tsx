import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { CraftingCurrency } from '@renderer/components/crafting/crafting-item.tsx'
import { Coins } from '@renderer/components/ui/coins.tsx'
import type { CraftingResult, CurrencyRequirement } from '@shared/crafting/types.ts'
import { COIN_CURRENCY_ID } from '@shared/wallet.ts'

function WalletStatus({ requirement }: Readonly<{ requirement: CurrencyRequirement }>) {
  const isCoin = requirement.currencyId === COIN_CURRENCY_ID
  if (requirement.owned === null) return <span className="faint small">Wallet unavailable</span>
  const owned = isCoin ? <Coins copper={requirement.owned} /> : requirement.owned.toLocaleString()
  if (requirement.missing === 0) {
    return (
      <span className="crafting-status small" data-done>
        You have {owned}
      </span>
    )
  }
  const missing = isCoin ? <Coins copper={requirement.missing} /> : requirement.missing.toLocaleString()
  return (
    <span className="crafting-status crafting-status--short small">
      You have {owned} · {missing} short
    </span>
  )
}

export function CostBreakdown({ result }: Readonly<{ result: CraftingResult }>) {
  const { currencyRef } = useCraftingCalculator()
  const totalAmount = result.trees.reduce((sum, tree) => sum + tree.totalQuantity, 0)
  const coins = result.currencyRequirements.find((row) => row.currencyId === COIN_CURRENCY_ID)
  const currencies = result.currencyRequirements.filter((row) => row.currencyId !== COIN_CURRENCY_ID)
  return (
    <div className="crafting-cost">
      <div className="crafting-cost-block">
        <span className="section-label">Cost</span>
        <Coins copper={result.totalCost} className="crafting-cost-total" />
        {totalAmount > 1 && (
          <span className="faint small">
            <Coins copper={result.totalCost / totalAmount} /> per item
          </span>
        )}
        {coins && <WalletStatus requirement={coins} />}
      </div>
      {currencies.length > 0 && (
        <div className="crafting-cost-block">
          <span className="section-label">Cost of currencies</span>
          <Coins copper={result.currencyOpportunityCost} className="crafting-cost-total" />
          <span className="faint small">estimated opportunity cost</span>
          <ul className="crafting-currency-list">
            {currencies.map((row) => (
              <li key={row.currencyId} className="crafting-currency-row" data-short={row.missing > 0 || undefined}>
                <CraftingCurrency currency={currencyRef(row.currencyId)} count={row.needed} />
                <WalletStatus requirement={row} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
