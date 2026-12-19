import type { MaterialTarget } from '@shared/legendary/tracker-types.ts'

/** Shopping-list headers for materials that several goals need, so their label and source stay in sync. */
export const MATERIAL_INFO = {
  'mystic-clover': { label: 'Mystic Clover', group: 'crafting', source: 'Mystic Forge' },
  'obsidian-shard': { label: 'Obsidian Shard', group: 'crafting', source: 'Karma vendors' },
  'shard-of-glory': { label: 'Shard of Glory', group: 'crafting', source: 'PvP reward tracks' },
  'gift-of-battle': { label: 'Gift of Battle', group: 'crafting', source: 'WvW reward track' },
  'spirit-shard': { label: 'Spirit Shard', group: 'wallet', source: 'Wallet' },
  karma: { label: 'Karma', group: 'wallet', source: 'Wallet' }
} as const satisfies Record<string, Pick<MaterialTarget, 'label' | 'group' | 'source'>>

export type SharedMaterialId = keyof typeof MATERIAL_INFO

export function material(id: SharedMaterialId, check: MaterialTarget['check']): MaterialTarget {
  return { id, ...MATERIAL_INFO[id], check }
}
