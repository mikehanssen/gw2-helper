import { mergeSessionHistory, renderSessionExport, sessionExportFileName, sessionTransferFileSchema } from '@shared/session-transfer.ts'
import type {
  AccountSessions,
  SessionExportFormat,
  SessionExportInput,
  SessionExportResult,
  SessionImportResult
} from '@shared/session-transfer.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import type { WalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'

/** Well above 100 accounts' worth of sessions with snapshots; anything bigger isn't one of our exports. */
export const MAX_IMPORT_BYTES = 50 * 1024 * 1024

/** Asks where to save (suggesting `defaultFileName`) and writes `content`; resolves with the path, or null when cancelled. */
export type SaveTextFile = (file: Readonly<{ defaultFileName: string; format: SessionExportFormat; content: string }>) => Promise<string | null>

/** Asks which JSON file to open; `content` is null when the file is larger than `maxBytes`. Null when cancelled. */
export type OpenTextFile = (maxBytes: number) => Promise<{ filePath: string; content: string | null } | null>

/** A failed export or import, with a message written for the user. */
export class SessionTransferError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SessionTransferError'
  }
}

export interface SessionTransferService {
  /** Every stored session of every account on this device, as JSON (importable) or CSV. */
  exportAll: (input: Readonly<SessionExportInput>) => Promise<SessionExportResult>
  /** Merges an exported file into the accounts added on this device, skipping sessions they already have. */
  importFile: () => Promise<SessionImportResult>
}

interface SessionTransferServiceDeps {
  accountService: Pick<AccountService, 'list'>
  repository: Pick<WalletSessionRepository, 'findByAccountId' | 'update'>
  saveTextFile: SaveTextFile
  openTextFile: OpenTextFile
  now?: () => Date
}

const NOT_AN_EXPORT_MESSAGE = 'That file isn’t a GW Helper play sessions export.'

function fileNameOf(filePath: string): string {
  return filePath.split(/[\\/]/).at(-1) ?? filePath
}

function parseExport(content: string) {
  let json: unknown
  try {
    json = JSON.parse(content)
  } catch {
    throw new SessionTransferError(NOT_AN_EXPORT_MESSAGE)
  }
  const parsed = sessionTransferFileSchema.safeParse(json)
  if (!parsed.success) throw new SessionTransferError(NOT_AN_EXPORT_MESSAGE)
  return parsed.data
}

export function createSessionTransferService({
  accountService,
  repository,
  saveTextFile,
  openTextFile,
  now = () => new Date()
}: Readonly<SessionTransferServiceDeps>): SessionTransferService {
  return {
    exportAll: async ({ format, mode }) => {
      const accounts: AccountSessions[] = []
      for (const account of await accountService.list()) {
        const { history } = await repository.findByAccountId(account.id)
        if (history.length > 0) accounts.push({ accountId: account.id, accountName: account.name, sessions: history })
      }
      const sessionCount = accounts.reduce((sum, account) => sum + account.sessions.length, 0)
      if (sessionCount === 0) throw new SessionTransferError('There are no play sessions to export yet.')
      const exportedAt = now()
      const filePath = await saveTextFile({
        defaultFileName: sessionExportFileName(format, exportedAt),
        format,
        content: renderSessionExport(accounts, format, mode, exportedAt)
      })
      return { fileName: filePath === null ? null : fileNameOf(filePath), sessionCount }
    },

    importFile: async () => {
      const opened = await openTextFile(MAX_IMPORT_BYTES)
      if (!opened) return { fileName: null, added: 0, duplicates: 0, overLimit: 0, skippedAccounts: [] }
      if (opened.content === null) throw new SessionTransferError('That file is too large to be a play sessions export.')
      const file = parseExport(opened.content)

      const knownIds = new Set((await accountService.list()).map((account) => account.id))
      const result: SessionImportResult = {
        fileName: fileNameOf(opened.filePath),
        added: 0,
        duplicates: 0,
        overLimit: 0,
        skippedAccounts: []
      }
      for (const account of file.accounts) {
        // Only accounts added here get sessions, so per-account files never gain orphaned entries.
        if (!knownIds.has(account.accountId)) {
          result.skippedAccounts.push(account.accountName)
          continue
        }
        // Merged inside the update so a session stopped meanwhile is kept.
        await repository.update(account.accountId, (state) => {
          const merged = mergeSessionHistory(state.history, account.sessions)
          result.added += merged.added
          result.duplicates += merged.duplicates
          result.overLimit += merged.overLimit
          return { ...state, history: merged.history }
        })
      }
      return result
    }
  }
}
