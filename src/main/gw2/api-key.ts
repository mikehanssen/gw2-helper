import { z } from 'zod'

/** GW2 keys are two concatenated GUIDs: 8-4-4-4-20-4-4-4-12 hex characters. */
const API_KEY_PATTERN =
  /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{20}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i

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

export const apiKeySchema = z
  .string()
  .trim()
  .regex(API_KEY_PATTERN, 'This does not look like a Guild Wars 2 API key.')

export function findMissingPermissions(granted: readonly string[]): string[] {
  return REQUIRED_PERMISSIONS.filter((permission) => !granted.includes(permission))
}
