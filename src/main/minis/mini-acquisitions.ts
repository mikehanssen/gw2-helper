import { z } from 'zod'
import type { CostPart } from '@shared/minis.ts'
import { askAll } from '@main/wiki/semantic-ask.ts'

/** Current (non-historical) vendor listings that sell a miniature. */
const VENDOR_QUERY =
  '[[Sells item.Has item type::Miniature]][[Is historical::false]]|?Sells item|?Sells item.Has game id|?Has item cost'
/** Every recipe whose output is a miniature; for minis these are all Mystic Forge recipes. */
const RECIPE_QUERY =
  '[[Has context::Recipe]][[Has item data object.Has item type::Miniature]]|?Has output game id|?Has ingredient with id'
/** The wiki rejects `||` conditions above roughly a dozen alternatives. */
const NAMES_PER_QUERY = 10
/** Queries printing record properties take the wiki 5–10 s to answer when not cached. */
const RECORD_QUERY_TIMEOUT_MS = 30_000
/** Names that would break out of an `ask` condition are never sent. */
const UNSAFE_NAME = /[[\]|{}]/

const pageRefsSchema = z.array(z.object({ fulltext: z.string() })).default([])
const numbersSchema = z.array(z.number()).default([])

const vendorPrintoutsSchema = z.object({
  'Sells item': pageRefsSchema,
  'Has game id': numbersSchema,
  'Has item cost': z
    .array(
      z.object({
        'Has item value': z.object({ item: z.array(z.string()) }),
        'Has item currency': z.object({ item: z.array(z.string()) })
      })
    )
    .default([])
})

const recipePrintoutsSchema = z.object({
  'Has output game id': numbersSchema,
  'Has ingredient with id': z
    .array(
      z.object({
        'Has ingredient name': z.object({ item: pageRefsSchema }),
        'Has ingredient quantity': z.object({ item: numbersSchema }),
        'Has ingredient id': z.object({ item: numbersSchema }).optional()
      })
    )
    .default([])
})

const itemPrintoutsSchema = z.object({ 'Has game id': numbersSchema, 'Has canonical name': z.array(z.string()).default([]) })

export interface VendorOffer {
  itemId: number
  itemName: string
  /** Currency name ("Coin", "Karma", "Candy Corn Cob"…) and amount. */
  costs: CostPart[]
}

export interface ForgeRecipe {
  itemId: number
  ingredients: CostPart[]
}

export interface MiniAcquisitionData {
  vendorOffers: VendorOffer[]
  forgeRecipes: ForgeRecipe[]
  /** Item IDs of the currencies and ingredients that are items, for Trading Post prices. Wallet currencies are absent. */
  itemIdsByName: ReadonlyMap<string, readonly number[]>
}

/** Wiki values are text and may carry thousands separators. */
function parseAmount(value: string | undefined): number | null {
  const amount = Number((value ?? '').replaceAll(',', ''))
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

function toCostPart(name: string | undefined, amount: number | null | undefined): CostPart[] {
  return name === undefined || amount === null || amount === undefined || amount <= 0 ? [] : [{ name, amount }]
}

async function fetchVendorOffers(fetchImpl: typeof fetch): Promise<VendorOffer[]> {
  const results = await askAll(fetchImpl, VENDOR_QUERY, vendorPrintoutsSchema, RECORD_QUERY_TIMEOUT_MS)
  return results.flatMap(({ printouts }) => {
    const itemId = printouts['Has game id'][0]
    const itemName = printouts['Sells item'][0]?.fulltext
    if (itemId === undefined || itemName === undefined) return []
    const costs = printouts['Has item cost'].flatMap((cost) =>
      toCostPart(cost['Has item currency'].item[0], parseAmount(cost['Has item value'].item[0]))
    )
    return costs.length === 0 ? [] : [{ itemId, itemName, costs }]
  })
}

function addIds(idsByName: ReadonlyMap<string, number[]>, name: string, ids: readonly number[]): Map<string, number[]> {
  const merged = [...new Set([...(idsByName.get(name) ?? []), ...ids])]
  return new Map(idsByName).set(name, merged)
}

/** Recipes carry their ingredients' item IDs, so ingredients need no separate name lookup. */
async function fetchForgeRecipes(
  fetchImpl: typeof fetch
): Promise<{ recipes: ForgeRecipe[]; idsByName: Map<string, number[]> }> {
  const results = await askAll(fetchImpl, RECIPE_QUERY, recipePrintoutsSchema, RECORD_QUERY_TIMEOUT_MS)
  let idsByName = new Map<string, number[]>()
  const recipes = results.flatMap(({ printouts }) => {
    const itemId = printouts['Has output game id'][0]
    if (itemId === undefined) return []
    const ingredients = printouts['Has ingredient with id'].flatMap((ingredient) => {
      const parts = toCostPart(ingredient['Has ingredient name'].item[0]?.fulltext, ingredient['Has ingredient quantity'].item[0])
      for (const part of parts) idsByName = addIds(idsByName, part.name, ingredient['Has ingredient id']?.item ?? [])
      return parts
    })
    return ingredients.length === 0 ? [] : [{ itemId, ingredients }]
  })
  return { recipes, idsByName }
}

function chunk<T>(values: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(values.length / size) }, (_, index) => values.slice(index * size, (index + 1) * size))
}

/** Several items can share a name (e.g. account-bound and tradable variants), so a name maps to every ID. */
async function fetchItemIdsByName(fetchImpl: typeof fetch, names: readonly string[]): Promise<Map<string, number[]>> {
  const safeNames = [...new Set(names)].filter((name) => !UNSAFE_NAME.test(name))
  const pages = await Promise.all(
    chunk(safeNames, NAMES_PER_QUERY).map((batch) =>
      askAll(
        fetchImpl,
        `[[Has context::Item]][[Has canonical name::${batch.join('||')}]]|?Has game id|?Has canonical name`,
        itemPrintoutsSchema
      )
    )
  )
  return pages.flat().reduce((idsByName, { printouts }) => {
    const name = printouts['Has canonical name'][0]
    return name === undefined ? idsByName : addIds(idsByName, name, printouts['Has game id'])
  }, new Map<string, number[]>())
}

/** Vendor offers and Mystic Forge recipes for every miniature, from the wiki (the API has neither). */
export async function fetchMiniAcquisitionData(fetchImpl: typeof fetch = fetch): Promise<MiniAcquisitionData> {
  const [vendorOffers, forge] = await Promise.all([fetchVendorOffers(fetchImpl), fetchForgeRecipes(fetchImpl)])
  const currencyNames = vendorOffers
    .flatMap((offer) => offer.costs.map((cost) => cost.name))
    .filter((name) => !forge.idsByName.has(name))
  const currencyIds = await fetchItemIdsByName(fetchImpl, currencyNames)
  return {
    vendorOffers,
    forgeRecipes: forge.recipes,
    itemIdsByName: new Map([...forge.idsByName, ...currencyIds])
  }
}
