import { z } from 'zod'

export { REQUIRED_PERMISSIONS, findMissingPermissions } from '@shared/permissions.ts'

/** GW2 keys are two concatenated GUIDs: 8-4-4-4-20-4-4-4-12 hex characters. */
const API_KEY_PATTERN =
  /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{20}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i

export const apiKeySchema = z
  .string()
  .trim()
  .regex(API_KEY_PATTERN, 'This does not look like a Guild Wars 2 API key.')
