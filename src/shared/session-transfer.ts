import { z } from 'zod'
import { accountIdInputSchema } from '@shared/ipc-inputs.ts'
import { goldPerHour, valuationModeSchema } from '@shared/loot-value.ts'
import type { ValuationMode } from '@shared/loot-value.ts'
import { breakdownSession } from '@shared/session-breakdown.ts'
import { MAX_WALLET_SESSIONS, walletSessionSchema } from '@shared/wallet-session.ts'
import type { WalletSession } from '@shared/wallet-session.ts'

export const SESSION_EXPORT_FORMATS = ['json', 'csv'] as const
export const sessionExportFormatSchema = z.enum(SESSION_EXPORT_FORMATS)
export type SessionExportFormat = z.infer<typeof sessionExportFormatSchema>

export const SESSION_TRANSFER_FORMAT = 'gw-helper-play-sessions'
/** Bumped when the JSON layout changes, so imports can tell exports apart. */
export const SESSION_TRANSFER_VERSION = 1
/** Far more accounts than anyone keeps; it bounds what an import file can ask the app to process. */
const MAX_TRANSFER_ACCOUNTS = 100
/** A full history is ~50 sessions; the margin allows merged exports from several devices. */
const MAX_TRANSFER_SESSIONS_PER_ACCOUNT = MAX_WALLET_SESSIONS * 10

export const sessionExportInputSchema = z.object({
  format: sessionExportFormatSchema,
  /** How the CSV values items; the JSON keeps the raw prices instead. */
  mode: valuationModeSchema
})

export type SessionExportInput = z.infer<typeof sessionExportInputSchema>

const accountSessionsSchema = z
  .object({
    /** The GW2 account GUID, the same on every device, so sessions land on the right account. */
    accountId: accountIdInputSchema,
    accountName: z.string().max(100),
    sessions: z.array(walletSessionSchema).max(MAX_TRANSFER_SESSIONS_PER_ACCOUNT)
  })
  .refine((account) => new Set(account.sessions.map((session) => session.id)).size === account.sessions.length, {
    message: 'Session IDs must be unique within an account'
  })

export const sessionTransferFileSchema = z.object({
  format: z.literal(SESSION_TRANSFER_FORMAT),
  version: z.literal(SESSION_TRANSFER_VERSION),
  exportedAt: z.string(),
  accounts: z.array(accountSessionsSchema).max(MAX_TRANSFER_ACCOUNTS)
})

export type AccountSessions = z.infer<typeof accountSessionsSchema>

export interface SessionExportResult {
  /** The saved file's name, or null when the save dialog was cancelled. */
  fileName: string | null
  sessionCount: number
}

export interface SessionImportResult {
  /** The imported file's name, or null when the open dialog was cancelled. */
  fileName: string | null
  /** Sessions new to this device. */
  added: number
  /** Sessions this device already had (same ID), left as they were. */
  duplicates: number
  /** New sessions not kept because the account already holds the newest `MAX_WALLET_SESSIONS`. */
  overLimit: number
  /** Names of accounts in the file that aren't added on this device; their sessions were skipped. */
  skippedAccounts: string[]
}

const CSV_COLUMNS = [
  'account',
  'id',
  'startedAt',
  'endedAt',
  'minutes',
  'valuation',
  'earnedCopper',
  'coinIncomeCopper',
  'lootCopper',
  'spentCopper',
  'boughtCopper',
  'soldCopper',
  'usedUpCopper',
  'crafts',
  'netCopper',
  'earnedPerHourCopper',
  'itemsPriced',
  'snapshots'
] as const

/** Every stored field, so the file can be imported on another device or analysed elsewhere. */
export function toSessionsJson(accounts: readonly AccountSessions[], exportedAt: string): string {
  const file = { format: SESSION_TRANSFER_FORMAT, version: SESSION_TRANSFER_VERSION, exportedAt, accounts }
  return `${JSON.stringify(file, null, 2)}\n`
}

/** Quoted, with a leading formula character neutralised so spreadsheets never run a cell as a formula. */
export function csvCell(value: string | number | boolean): string {
  if (typeof value !== 'string') return String(value)
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

function minutesBetween(startedAt: string, endedAt: string): number {
  return Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 60_000)
}

function toCsvRow(accountName: string, session: Readonly<WalletSession>, mode: ValuationMode): string {
  const breakdown = breakdownSession(session, mode)
  const cells: Record<(typeof CSV_COLUMNS)[number], string | number | boolean> = {
    account: accountName,
    id: session.id,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    minutes: minutesBetween(session.startedAt, session.endedAt),
    valuation: mode,
    earnedCopper: breakdown.earned,
    coinIncomeCopper: breakdown.coinIncome,
    lootCopper: breakdown.loot,
    spentCopper: breakdown.spent,
    boughtCopper: breakdown.bought,
    soldCopper: breakdown.sold,
    usedUpCopper: breakdown.usedUp,
    crafts: breakdown.crafted,
    netCopper: breakdown.net,
    earnedPerHourCopper: goldPerHour(breakdown.earned, session.startedAt, session.endedAt) ?? '',
    itemsPriced: breakdown.hasItemValues,
    snapshots: session.checkpoints.length
  }
  return CSV_COLUMNS.map((column) => csvCell(cells[column])).join(',')
}

/** One row per session with its breakdown in copper, valued with `mode`. */
export function toSessionsCsv(accounts: readonly AccountSessions[], mode: ValuationMode): string {
  const rows = accounts.flatMap((account) => account.sessions.map((session) => toCsvRow(account.accountName, session, mode)))
  return `${[CSV_COLUMNS.join(','), ...rows].join('\r\n')}\r\n`
}

/** `gw-helper-play-sessions-2026-12-20.json` */
export function sessionExportFileName(format: SessionExportFormat, now: Date): string {
  return `gw-helper-play-sessions-${now.toISOString().slice(0, 10)}.${format}`
}

export function renderSessionExport(
  accounts: readonly AccountSessions[],
  format: SessionExportFormat,
  mode: ValuationMode,
  now: Date
): string {
  return format === 'json' ? toSessionsJson(accounts, now.toISOString()) : toSessionsCsv(accounts, mode)
}

export interface MergedHistory {
  /** Newest first, at most `MAX_WALLET_SESSIONS`. */
  history: WalletSession[]
  added: number
  duplicates: number
  overLimit: number
}

/**
 * Adds imported sessions whose ID this account doesn't have yet; sessions already here win, so importing the same
 * file twice changes nothing. Session IDs are random UUIDs, so they never clash between devices.
 */
export function mergeSessionHistory(existing: readonly WalletSession[], incoming: readonly WalletSession[]): MergedHistory {
  const knownIds = new Set(existing.map((session) => session.id))
  const fresh = incoming.filter((session) => !knownIds.has(session.id))
  const history = [...existing, ...fresh]
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || a.id.localeCompare(b.id))
    .slice(0, MAX_WALLET_SESSIONS)
  const keptIds = new Set(history.map((session) => session.id))
  const added = fresh.filter((session) => keptIds.has(session.id)).length
  return { history, added, duplicates: incoming.length - fresh.length, overLimit: fresh.length - added }
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** "Imported 3 sessions from x.json. 2 were already here." and so on, for the import status line. */
export function describeImportResult(result: Readonly<SessionImportResult>): string {
  const parts = [
    result.added === 0
      ? `No new sessions in ${result.fileName ?? 'the file'}.`
      : `Imported ${plural(result.added, 'session')} from ${result.fileName ?? 'the file'}.`
  ]
  if (result.duplicates > 0) parts.push(`${plural(result.duplicates, 'session')} already here were kept as they were.`)
  if (result.overLimit > 0) {
    parts.push(`${plural(result.overLimit, 'older session')} didn’t fit: each account keeps its newest ${MAX_WALLET_SESSIONS}.`)
  }
  if (result.skippedAccounts.length > 0) {
    parts.push(`Skipped accounts not added on this device: ${result.skippedAccounts.join(', ')}.`)
  }
  return parts.join(' ')
}
