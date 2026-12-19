import { useEffect, useMemo, useState } from 'react'
import { formatGold } from '@renderer/lib/format.ts'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import { distinctItemIds, valueItemStacks } from '@shared/loot-value.ts'
import type { ItemStack, ItemValues } from '@shared/loot-value.ts'

export interface ItemWorth {
  /** Copper for `count` of the item; undefined while prices load or when the item cannot be sold. */
  worthOf: (itemId: number, count: number) => number | undefined
  /** Worth of a subset of the stacks (a bank tab, a bag); null until prices have loaded. */
  totalOf: (stacks: readonly ItemStack[]) => number | null
  /** Worth of every stack passed in; null until prices have loaded. */
  total: number | null
  isLoading: boolean
  error: string | null
}

const NO_VALUES: ItemValues = {}

interface LoadedValues {
  itemIds: readonly number[]
  values: ItemValues | null
  error: string | null
}

/**
 * Values item stacks at the remembered valuation mode (shared with play sessions). `stacks` must be memoized:
 * a new array refetches prices, which the main process caches for 15 minutes.
 */
export function useItemWorth(stacks: readonly ItemStack[]): ItemWorth {
  const { valuationMode } = useWalletSession()
  const itemIds = useMemo(() => distinctItemIds(stacks), [stacks])
  const [loaded, setLoaded] = useState<LoadedValues | null>(null)

  useEffect(
    function loadValuesForContents() {
      if (itemIds.length === 0) return
      let isCurrent = true
      window.gwHelper.prices
        .getItemValues(itemIds)
        .then((result) => {
          if (isCurrent) setLoaded({ itemIds, values: unwrap(result), error: null })
        })
        .catch((caught: unknown) => {
          if (!isCurrent) return
          setLoaded((previous) => ({ itemIds, values: previous?.values ?? null, error: toErrorMessage(caught) }))
        })
      return () => {
        isCurrent = false
      }
    },
    [itemIds]
  )

  // Values from a previous load keep showing while a refresh is in flight.
  const values = itemIds.length === 0 ? NO_VALUES : (loaded?.values ?? null)
  const valuation = useMemo(
    () => (values ? valueItemStacks(stacks, values, valuationMode) : null),
    [stacks, values, valuationMode]
  )

  return useMemo(() => {
    const worthOf = (itemId: number, count: number): number | undefined => {
      const unit = valuation?.unitValues.get(itemId)
      return unit && unit.basis !== 'none' ? unit.unitValue * count : undefined
    }
    return {
      worthOf,
      totalOf: (subset: readonly ItemStack[]) =>
        valuation ? subset.reduce((sum, stack) => sum + (worthOf(stack.itemId, stack.count) ?? 0), 0) : null,
      total: valuation?.total ?? null,
      isLoading: itemIds.length > 0 && loaded?.itemIds !== itemIds,
      error: loaded?.itemIds === itemIds ? loaded.error : null
    }
  }, [valuation, itemIds, loaded])
}

/** " · 12g 40s" after a group's slot count, or nothing until prices have loaded. */
export function formatWorthSuffix(total: number | null): string {
  return total === null ? '' : ` · ${formatGold(total)}`
}
