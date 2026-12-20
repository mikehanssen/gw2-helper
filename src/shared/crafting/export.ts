import { z } from 'zod'
import { sortShoppingRows } from '@shared/crafting/derived.ts'
import type { CraftingResult, ShoppingOrder } from '@shared/crafting/types.ts'
import { csvCell } from '@shared/session-transfer.ts'

export const craftingExportSectionSchema = z.enum(['shopping', 'usedOwned'])
export type CraftingExportSection = z.infer<typeof craftingExportSectionSchema>

function nameOf(result: Readonly<CraftingResult>, itemId: number): string {
  return result.items[itemId]?.name ?? `Item #${itemId}`
}

function toCsv(header: readonly string[], rows: readonly (readonly (string | number)[])[]): string {
  return `${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n')}\n`
}

/** Prices in copper so a spreadsheet can sum them. */
export function shoppingCsv(result: Readonly<CraftingResult>, order: ShoppingOrder): string {
  const rows = sortShoppingRows(result.shopping, order, (itemId) => nameOf(result, itemId)).map((row) => [
    row.itemId,
    nameOf(result, row.itemId),
    row.count,
    row.priceEach ?? '',
    row.total ?? ''
  ])
  return toCsv(['Item ID', 'Item', 'Count', 'Price each (copper)', 'Total (copper)'], rows)
}

export function usedOwnedCsv(result: Readonly<CraftingResult>): string {
  const rows = result.usedOwned.map((row) => [
    row.itemId,
    nameOf(result, row.itemId),
    row.count,
    result.owned[row.itemId]?.total ?? 0
  ])
  return toCsv(['Item ID', 'Item', 'Used', 'Total owned'], rows)
}
