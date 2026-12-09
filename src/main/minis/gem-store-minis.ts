import { z } from 'zod'
import { askAll } from '@main/wiki/semantic-ask.ts'

/** The GW2 API has no acquisition data; the wiki sorts minis sold for gems into these categories. */
const GEM_STORE_CATEGORIES: readonly string[] = ['Gem Store miniatures', 'Black Lion Chest miniatures']

const printoutsSchema = z.object({ 'Has game id': z.array(z.number().int()).default([]) })

async function fetchCategoryItemIds(fetchImpl: typeof fetch, category: string): Promise<number[]> {
  const results = await askAll(fetchImpl, `[[Category:${category}]]|?Has game id`, printoutsSchema)
  return results.flatMap((result) => result.printouts['Has game id'])
}

/** Item IDs of every miniature the wiki lists as sold in the Gem Store or Black Lion Chests. */
export async function fetchGemStoreMiniItemIds(fetchImpl: typeof fetch = fetch): Promise<ReadonlySet<number>> {
  const perCategory = await Promise.all(GEM_STORE_CATEGORIES.map((category) => fetchCategoryItemIds(fetchImpl, category)))
  return new Set(perCategory.flat())
}
