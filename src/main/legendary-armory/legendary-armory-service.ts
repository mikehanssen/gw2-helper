import type { ArmoryCategory, ArmoryCategoryId, ArmoryItem, LegendaryArmory } from '@shared/legendary-armory.ts'
import type { Gw2Client } from '@main/gw2/gw2-client.ts'
import type { ItemStack, ItemSummary, LegendaryArmoryDefinition } from '@main/gw2/gw2-schemas.ts'

export interface LegendaryArmoryService {
  /** Every armory item with the account's unlocked count; always fetches the account's current armory. */
  getArmory: (accountId: string) => Promise<LegendaryArmory>
}

interface LegendaryArmoryServiceDeps {
  gw2Client: Gw2Client
  getApiKey: (accountId: string) => Promise<string>
  now?: () => Date
}

interface ArmoryCatalog {
  definitions: LegendaryArmoryDefinition[]
  summaries: Map<number, ItemSummary>
}

/** Display order of the categories, matching the in-game armory panel. */
const CATEGORIES: readonly { id: ArmoryCategoryId; name: string }[] = [
  { id: 'heavy-armor', name: 'Heavy armor' },
  { id: 'medium-armor', name: 'Medium armor' },
  { id: 'light-armor', name: 'Light armor' },
  { id: 'weapons', name: 'Weapons' },
  { id: 'back', name: 'Back items' },
  { id: 'trinkets', name: 'Trinkets' },
  { id: 'runes', name: 'Runes' },
  { id: 'sigils', name: 'Sigils' },
  { id: 'relics', name: 'Relics' },
  { id: 'other', name: 'Other' }
]

const ARMOR_CATEGORIES: Readonly<Record<string, ArmoryCategoryId>> = {
  Heavy: 'heavy-armor',
  Medium: 'medium-armor',
  Light: 'light-armor'
}

const ARMOR_SLOT_ORDER = ['Helm', 'Shoulders', 'Coat', 'Gloves', 'Leggings', 'Boots', 'HelmAquatic']

function categoryOf(summary: ItemSummary | undefined): ArmoryCategoryId {
  switch (summary?.type) {
    case 'Armor':
      return ARMOR_CATEGORIES[summary.details?.weight_class ?? ''] ?? 'other'
    case 'Weapon':
      return 'weapons'
    case 'Back':
      return 'back'
    case 'Trinket':
      return 'trinkets'
    case 'Relic':
      return 'relics'
    case 'UpgradeComponent':
      if (summary.details?.type === 'Rune') return 'runes'
      if (summary.details?.type === 'Sigil') return 'sigils'
      return 'other'
    default:
      return 'other'
  }
}

/** Armor follows the in-game slot order (helm to boots); everything else is alphabetical. */
function slotRank(summary: ItemSummary | undefined): number {
  if (summary?.type !== 'Armor') return 0
  const index = ARMOR_SLOT_ORDER.indexOf(summary.details?.type ?? '')
  return index === -1 ? ARMOR_SLOT_ORDER.length : index
}

function groupByCategory(
  definitions: readonly LegendaryArmoryDefinition[],
  counts: ReadonlyMap<number, number>,
  summaries: ReadonlyMap<number, ItemSummary>
): ArmoryCategory[] {
  const ranked = definitions.map((definition) => {
    const summary = summaries.get(definition.id)
    const item: ArmoryItem = {
      itemId: definition.id,
      name: summary?.name ?? `Unknown item #${definition.id}`,
      icon: summary?.icon ?? null,
      count: Math.max(0, counts.get(definition.id) ?? 0),
      maxCount: definition.max_count
    }
    return { item, category: categoryOf(summary), rank: slotRank(summary) }
  })
  return CATEGORIES.map(({ id, name }) => ({
    id,
    name,
    items: ranked
      .filter((entry) => entry.category === id)
      .sort((a, b) => a.rank - b.rank || a.item.name.localeCompare(b.item.name))
      .map((entry) => entry.item)
  })).filter((category) => category.items.length > 0)
}

/** Items the account holds that the public list does not describe yet (e.g. right after a game update). */
function undescribedDefinitions(
  stacks: readonly ItemStack[],
  definitions: readonly LegendaryArmoryDefinition[]
): LegendaryArmoryDefinition[] {
  const known = new Set(definitions.map((definition) => definition.id))
  return stacks
    .filter((stack) => !known.has(stack.id))
    .map((stack) => ({ id: stack.id, max_count: Math.max(1, stack.count) }))
}

export function createLegendaryArmoryService({
  gw2Client,
  getApiKey,
  now = () => new Date()
}: Readonly<LegendaryArmoryServiceDeps>): LegendaryArmoryService {
  // The item list is public and only changes with game updates, so it is fetched once per launch.
  let catalogRequest: Promise<ArmoryCatalog> | null = null

  async function loadCatalog(): Promise<ArmoryCatalog> {
    const definitions = await gw2Client.getLegendaryArmoryDefinitions()
    const summaries = await gw2Client.getItemSummaries(definitions.map((definition) => definition.id))
    return { definitions, summaries: new Map(summaries.map((summary) => [summary.id, summary])) }
  }

  function getCatalog(): Promise<ArmoryCatalog> {
    catalogRequest ??= loadCatalog().catch((error: unknown) => {
      catalogRequest = null
      throw error
    })
    return catalogRequest
  }

  return {
    getArmory: async (accountId) => {
      const apiKey = await getApiKey(accountId)
      const [stacks, catalog] = await Promise.all([gw2Client.getLegendaryArmory(apiKey), getCatalog()])
      const extras = undescribedDefinitions(stacks, catalog.definitions)
      const extraSummaries = await gw2Client.getItemSummaries(extras.map((definition) => definition.id))
      const summaries = new Map([...catalog.summaries, ...extraSummaries.map((summary) => [summary.id, summary] as const)])
      const counts = new Map(stacks.map((stack) => [stack.id, stack.count]))
      return {
        fetchedAt: now().toISOString(),
        categories: groupByCategory([...catalog.definitions, ...extras], counts, summaries)
      }
    }
  }
}
