/**
 * Permissions a key must hold to count as "full access". Keep in sync with
 * https://wiki.guildwars2.com/wiki/API:2/tokeninfo when ArenaNet adds scopes.
 */
export const REQUIRED_PERMISSIONS = [
  'account',
  'builds',
  'characters',
  'guilds',
  'inventories',
  'progression',
  'pvp',
  'tradingpost',
  'unlocks',
  'wallet',
  'wvw'
] as const

export type Permission = (typeof REQUIRED_PERMISSIONS)[number]

/** What stops working without a permission, for the settings warning. */
export const PERMISSION_FEATURES: Readonly<Partial<Record<Permission, string>>> = {
  builds: 'character builds and equipment templates',
  characters: 'the Characters tab, crafting levels and character bags',
  inventories: 'material, bank and inventory counts',
  progression: 'achievements, collections, masteries and the Story Journal',
  unlocks: 'recipes, miniatures and the Legendary Armory',
  wallet: 'wallet currencies'
}

export function findMissingPermissions(granted: readonly string[]): Permission[] {
  return REQUIRED_PERMISSIONS.filter((permission) => !granted.includes(permission))
}
