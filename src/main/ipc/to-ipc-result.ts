import type { IpcResult } from '@shared/ipc.ts'
import { AccountNotFoundError } from '@main/accounts/account-repository.ts'
import { AccountError, ACCOUNT_NOT_FOUND_MESSAGE } from '@main/accounts/account-service.ts'
import { ArcdpsError } from '@main/arcdps/arcdps-service.ts'
import { CharacterNotFoundError } from '@main/characters/characters-service.ts'
import { CombatLogError } from '@main/combat-logs/combat-log-service.ts'
import { DpsReportError } from '@main/combat-logs/dps-report-client.ts'
import { EncounterSummaryError } from '@main/combat-logs/encounter-summary.ts'
import { Gw2ApiError } from '@main/gw2/gw2-client.ts'
import { logger } from '@main/logger.ts'
import { UpdateError } from '@main/updates/github-release-checker.ts'
import { SessionTransferError } from '@main/wallet/session-transfer-service.ts'
import { WikiContentError } from '@main/wiki/wiki-content-service.ts'

/** GW2 answers 400 "invalid key" for unknown keys and 401/403 for revoked or under-scoped ones. */
const KEY_REJECTED_STATUSES: readonly number[] = [400, 401, 403]
const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.'

function toUserMessage(error: unknown): string {
  if (error instanceof AccountError) return error.message
  if (error instanceof AccountNotFoundError) return ACCOUNT_NOT_FOUND_MESSAGE
  if (error instanceof CharacterNotFoundError) return error.message
  // Our own messages, written for the user; upstream wiki text is never passed through.
  if (error instanceof WikiContentError) return error.message
  if (error instanceof UpdateError) return error.message
  if (error instanceof SessionTransferError) return error.message
  if (error instanceof ArcdpsError || error instanceof CombatLogError) return error.message
  // Our own messages; dps.report's error text is never passed through.
  if (error instanceof DpsReportError || error instanceof EncounterSummaryError) return error.message
  if (error instanceof Gw2ApiError) {
    if (error.status !== null && KEY_REJECTED_STATUSES.includes(error.status)) {
      return 'The Guild Wars 2 API rejected this key. It may have been deleted or mistyped.'
    }
    // Upstream error text is untrusted; only our own messages (no HTTP status) are shown verbatim.
    return error.status === null ? error.message : `The Guild Wars 2 API returned an error (HTTP ${error.status}).`
  }
  return GENERIC_ERROR_MESSAGE
}

export async function toIpcResult<T>(operation: string, run: () => Promise<T>): Promise<IpcResult<T>> {
  try {
    return { success: true, data: await run(), error: null }
  } catch (error) {
    // Only the error type/message is logged — never the arguments, which may contain an API key.
    logger.warn(`IPC operation "${operation}" failed`, error)
    return { success: false, data: null, error: toUserMessage(error) }
  }
}
