// Regenerates src/shared/crafting/data/custom-recipes.json: the Mystic Forge recipes and merchant offers the GW2 API
// doesn't provide, read from the GW2 wiki's Semantic MediaWiki data. Run after a game update:
//   npm run recipes:generate   (node scripts/generate-custom-recipes.mts)
// Merchant offers are only looked up for untradable recipe ingredients (Gift of Craftsmanship, Obsidian Shard, …),
// which keeps the file small and the run to a few minutes.

import { writeFile } from 'node:fs/promises'

const WIKI_API = 'https://wiki.guildwars2.com/api.php'
const GW2_API = 'https://api.guildwars2.com/v2'
const OUTPUT_PATH = new URL('../src/shared/crafting/data/custom-recipes.json', import.meta.url)
const USER_AGENT = 'gw-helper custom recipe generator'
/** Without it /v2/recipes answers in the old format (`item_id`, no ingredient `type`), like the app's client. */
const GW2_SCHEMA_VERSION = 'latest'
const ASK_PAGE_SIZE = 100
const API_PAGE_SIZE = 200
const CONCURRENCY = 4
const MAX_ATTEMPTS = 5
const RETRY_DELAY_MS = 2000

type Ingredient = { type: 'Item' | 'Currency'; id: number; count: number }

interface CustomRecipe {
  key: string
  outputItemId: number
  outputCount: number
  source: 'mystic-forge' | 'merchant'
  ingredients: Ingredient[]
  merchantName?: string
  dailyCap?: number
  weeklyCap?: number
}

interface ApiRecipe {
  output_item_id: number
  ingredients: { id: number; type: string }[]
}

type Printouts = Record<string, unknown[]>
type RecordValue = Record<string, { item: unknown[] }>

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** The wiki answers 503 or drops connections under load; back off and retry instead of failing the whole run. */
async function fetchJson<T>(url: string): Promise<T> {
  const headers = { 'User-Agent': USER_AGENT, 'X-Schema-Version': GW2_SCHEMA_VERSION }
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { headers })
      if (response.ok) return (await response.json()) as T
      if (response.status < 500) throw new Error(`${response.status} for ${url}`, { cause: 'permanent' })
      if (attempt >= MAX_ATTEMPTS) throw new Error(`${response.status} for ${url}`)
    } catch (error) {
      if (attempt >= MAX_ATTEMPTS || (error instanceof Error && error.cause === 'permanent')) throw error
    }
    await sleep(RETRY_DELAY_MS * attempt)
  }
}

async function ask(query: string, offset = 0): Promise<{ results: Record<string, { printouts: Printouts }>; next?: number }> {
  const params = new URLSearchParams({ action: 'ask', format: 'json', query: `${query}|limit=${ASK_PAGE_SIZE}|offset=${offset}` })
  const body = await fetchJson<{ query: { results: unknown }; 'query-continue-offset'?: number }>(`${WIKI_API}?${params}`)
  // SMW answers an empty result set with [] instead of {}.
  const results = Array.isArray(body.query.results) ? {} : (body.query.results as Record<string, { printouts: Printouts }>)
  return { results, next: body['query-continue-offset'] }
}

async function askAll(query: string): Promise<[string, Printouts][]> {
  const rows: [string, Printouts][] = []
  let offset: number | undefined = 0
  while (offset !== undefined) {
    const page = await ask(query, offset)
    rows.push(...Object.entries(page.results).map(([name, row]): [string, Printouts] => [name, row.printouts]))
    offset = page.next && page.next > offset ? page.next : undefined
  }
  return rows
}

async function mapConcurrent<T, R>(items: readonly T[], task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const index = next++
      results[index] = await task(items[index])
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  return results
}

function firstNumber(values: unknown[] | undefined): number | undefined {
  const value = Number(values?.[0])
  return Number.isFinite(value) && value > 0 ? value : undefined
}

function recordField(record: RecordValue, field: string): unknown {
  return record[field]?.item?.[0]
}

async function mysticForgeRecipes(): Promise<CustomRecipe[]> {
  const rows = await askAll(
    '[[Has recipe source::Mystic forge]]|?Has output game id|?Has output quantity|?Has ingredient with id'
  )
  const recipes: CustomRecipe[] = []
  let skipped = 0
  for (const [name, printouts] of rows) {
    const outputItemId = firstNumber(printouts['Has output game id'])
    const records = (printouts['Has ingredient with id'] ?? []) as RecordValue[]
    const ingredients = records.map((record) => ({
      type: 'Item' as const,
      id: Number(recordField(record, 'Has ingredient id')),
      count: Number(recordField(record, 'Has ingredient quantity'))
    }))
    const isComplete = ingredients.length > 0 && ingredients.every((part) => part.id > 0 && part.count > 0)
    if (!outputItemId || !isComplete) {
      skipped++
      continue
    }
    recipes.push({
      key: `mf:${name}`,
      outputItemId,
      outputCount: firstNumber(printouts['Has output quantity']) ?? 1,
      source: 'mystic-forge',
      ingredients
    })
  }
  console.info(`Mystic Forge: ${recipes.length} recipes, ${skipped} skipped without IDs`)
  return recipes
}

async function officialRecipes(): Promise<ApiRecipe[]> {
  const ids = await fetchJson<number[]>(`${GW2_API}/recipes`)
  const pages = Array.from({ length: Math.ceil(ids.length / API_PAGE_SIZE) }, (_, page) =>
    ids.slice(page * API_PAGE_SIZE, (page + 1) * API_PAGE_SIZE)
  )
  const results = await mapConcurrent(pages, (page) => fetchJson<ApiRecipe[]>(`${GW2_API}/recipes?ids=${page.join(',')}`))
  return results.flat()
}

/**
 * Untradable ingredients, even ones some recipe makes: Obsidian Shard has an odd Mystic Forge recipe, but the karma
 * merchant is how everyone gets it. The app picks the cheapest way per item.
 */
async function merchantCandidates(recipes: readonly { outputItemId: number; ingredients: readonly { id: number; type: string }[] }[]): Promise<number[]> {
  const tradable = new Set(await fetchJson<number[]>(`${GW2_API}/commerce/prices`))
  const ingredients = new Set(
    recipes.flatMap((recipe) => recipe.ingredients.filter((part) => part.type === 'Item').map((part) => part.id))
  )
  return [...ingredients].filter((id) => !tradable.has(id)).sort((a, b) => a - b)
}

function createNameResolver(currencyIds: ReadonlyMap<string, number>) {
  const itemIds = new Map<string, Promise<number | undefined>>()
  const itemId = (name: string): Promise<number | undefined> => {
    const cached = itemIds.get(name)
    if (cached) return cached
    const lookup = ask(`[[${name}]]|?Has game id`).then((page) => firstNumber(Object.values(page.results)[0]?.printouts['Has game id']))
    itemIds.set(name, lookup)
    return lookup
  }
  return async (name: string): Promise<{ type: Ingredient['type']; id: number } | undefined> => {
    const currencyId = currencyIds.get(name)
    if (currencyId) return { type: 'Currency', id: currencyId }
    const id = await itemId(name)
    return id ? { type: 'Item', id } : undefined
  }
}

async function offersFor(itemId: number, resolve: ReturnType<typeof createNameResolver>): Promise<CustomRecipe[]> {
  const rows = await askAll(
    `[[Sells item.Has game id::${itemId}]][[Has availability::Current]]|?Has item quantity|?Has item cost|?Has vendor|?Has daily purchase cap|?Has weekly purchase cap`
  )
  const bySignature = new Map<string, CustomRecipe>()
  for (const [name, printouts] of rows) {
    const costs = (printouts['Has item cost'] ?? []) as RecordValue[]
    const ingredients: Ingredient[] = []
    for (const cost of costs) {
      const resolved = await resolve(String(recordField(cost, 'Has item currency')))
      const count = Number(recordField(cost, 'Has item value'))
      if (!resolved || !(count > 0)) break
      ingredients.push({ ...resolved, count })
    }
    if (ingredients.length === 0 || ingredients.length !== costs.length) continue
    const signature = JSON.stringify(ingredients)
    if (bySignature.has(signature)) continue
    const vendor = (printouts['Has vendor']?.[0] as { fulltext?: string } | undefined)?.fulltext ?? name.split('#')[0]
    bySignature.set(signature, {
      key: `merchant:${name}`,
      outputItemId: itemId,
      outputCount: firstNumber(printouts['Has item quantity']) ?? 1,
      source: 'merchant',
      ingredients,
      merchantName: vendor,
      dailyCap: firstNumber(printouts['Has daily purchase cap']),
      weeklyCap: firstNumber(printouts['Has weekly purchase cap'])
    })
  }
  // Every distinct offer is kept; the app picks the cheapest at its own currency prices.
  return [...bySignature.values()]
}

async function main(): Promise<void> {
  const mysticForge = await mysticForgeRecipes()
  const official = await officialRecipes()
  const typed = official.filter((recipe) => recipe.ingredients.every((part) => typeof part.type === 'string'))
  if (typed.length !== official.length) throw new Error('Official recipes came back without ingredient types')
  console.info(`Official recipes: ${official.length}`)

  const candidates = await merchantCandidates([
    ...official.map((recipe) => ({ outputItemId: recipe.output_item_id, ingredients: recipe.ingredients })),
    ...mysticForge
  ])
  console.info(`Looking up merchant offers for ${candidates.length} untradable ingredients…`)
  const currencies = await fetchJson<{ id: number; name: string }[]>(`${GW2_API}/currencies?ids=all`)
  const resolve = createNameResolver(new Map(currencies.map((currency) => [currency.name, currency.id])))
  const merchant = (await mapConcurrent(candidates, (id) => offersFor(id, resolve))).flat()
  console.info(`Merchant: ${merchant.length} offers`)

  const recipes = [...mysticForge, ...merchant].sort((a, b) => a.outputItemId - b.outputItemId || a.key.localeCompare(b.key))
  const file = { generatedAt: new Date().toISOString(), source: 'wiki.guildwars2.com (Semantic MediaWiki)', recipes }
  await writeFile(OUTPUT_PATH, `${JSON.stringify(file, null, 1)}\n`)
  console.info(`Wrote ${recipes.length} recipes to ${OUTPUT_PATH.pathname}`)
}

await main()
