import { describe, expect, it } from 'vitest'
import {
  describeImportResult,
  mergeSessionHistory,
  renderSessionExport,
  sessionExportFileName,
  sessionTransferFileSchema,
  toSessionsCsv,
  toSessionsJson
} from '@shared/session-transfer.ts'
import type { AccountSessions } from '@shared/session-transfer.ts'
import { buildWalletSession } from '@shared/session-test-fixtures.ts'
import { MAX_WALLET_SESSIONS } from '@shared/wallet-session.ts'

const SESSION = buildWalletSession({
  id: 'abc',
  changes: [{ id: 1, name: 'Coin', icon: '', before: 1_000, after: 1_500 }]
})
const ACCOUNTS: AccountSessions[] = [{ accountId: 'account-1', accountName: 'Test Account.1234', sessions: [SESSION] }]

function sessionAt(id: string, hour: number) {
  const startedAt = `2026-12-18T${String(hour).padStart(2, '0')}:00:00.000Z`
  return buildWalletSession({ id, startedAt, endedAt: startedAt })
}

describe('toSessionsJson', () => {
  it('test_toSessionsJson_accounts_parsesBackThroughImportSchema', () => {
    const parsed = sessionTransferFileSchema.parse(JSON.parse(toSessionsJson(ACCOUNTS, '2026-12-20T00:00:00.000Z')))

    expect(parsed).toEqual({
      format: 'gw-helper-play-sessions',
      version: 1,
      exportedAt: '2026-12-20T00:00:00.000Z',
      accounts: ACCOUNTS
    })
  })
})

describe('sessionTransferFileSchema', () => {
  it('test_sessionTransferFileSchema_repeatedSessionId_rejects', () => {
    const file = JSON.parse(toSessionsJson([{ ...ACCOUNTS[0]!, sessions: [SESSION, SESSION] }], '')) as unknown

    expect(sessionTransferFileSchema.safeParse(file).success).toBe(false)
  })

  it('test_sessionTransferFileSchema_otherFormat_rejects', () => {
    expect(sessionTransferFileSchema.safeParse({ format: 'something-else', version: 1, exportedAt: '', accounts: [] }).success).toBe(
      false
    )
  })
})

describe('toSessionsCsv', () => {
  it('test_toSessionsCsv_session_writesHeaderAndBreakdownRow', () => {
    const [header, row, trailing] = toSessionsCsv(ACCOUNTS, 'vendor').split('\r\n')

    expect(header?.split(',').slice(0, 3)).toEqual(['account', 'id', 'startedAt'])
    expect(row).toBe(
      '"Test Account.1234","abc","2026-12-18T10:00:00.000Z","2026-12-18T12:00:00.000Z",120,"vendor",500,500,0,0,0,0,0,0,500,250,false,0'
    )
    expect(trailing).toBe('')
  })

  it('test_toSessionsCsv_formulaLikeText_isNeutralised', () => {
    const row = toSessionsCsv([{ ...ACCOUNTS[0]!, accountName: '=HYPERLINK("x")' }], 'vendor').split('\r\n')[1]

    expect(row?.startsWith(`"'=HYPERLINK(""x"")",`)).toBe(true)
  })
})

describe('sessionExportFileName', () => {
  it('test_sessionExportFileName_format_usesDateAndExtension', () => {
    expect(sessionExportFileName('csv', new Date('2026-12-20T15:00:00Z'))).toBe('gw-helper-play-sessions-2026-12-20.csv')
  })
})

describe('renderSessionExport', () => {
  it('test_renderSessionExport_csvFormat_rendersCsv', () => {
    expect(renderSessionExport(ACCOUNTS, 'csv', 'vendor', new Date()).startsWith('account,')).toBe(true)
  })
})

describe('mergeSessionHistory', () => {
  it('test_mergeSessionHistory_newAndKnownSessions_addsOnlyNewNewestFirst', () => {
    const existing = [sessionAt('b', 12), sessionAt('a', 10)]
    const incoming = [{ ...sessionAt('a', 10), changes: [{ id: 1, name: 'Coin', icon: '', before: 0, after: 1 }] }, sessionAt('c', 11)]

    const merged = mergeSessionHistory(existing, incoming)

    expect(merged.history.map((session) => session.id)).toEqual(['b', 'c', 'a'])
    expect(merged.history[2]?.changes).toEqual([])
    expect(merged).toMatchObject({ added: 1, duplicates: 1, overLimit: 0 })
  })

  it('test_mergeSessionHistory_sameFileTwice_changesNothing', () => {
    const first = mergeSessionHistory([], [sessionAt('a', 10), sessionAt('b', 11)])

    const second = mergeSessionHistory(first.history, [sessionAt('a', 10), sessionAt('b', 11)])

    expect(second).toEqual({ history: first.history, added: 0, duplicates: 2, overLimit: 0 })
  })

  it('test_mergeSessionHistory_overLimit_keepsNewestAndCountsDropped', () => {
    const existing = Array.from({ length: MAX_WALLET_SESSIONS }, (_, index) => sessionAt(`e${index}`, 12))

    const merged = mergeSessionHistory(existing, [sessionAt('older', 1), sessionAt('newer', 23)])

    expect(merged.history).toHaveLength(MAX_WALLET_SESSIONS)
    expect(merged.history[0]?.id).toBe('newer')
    expect(merged).toMatchObject({ added: 1, overLimit: 1 })
  })
})

describe('describeImportResult', () => {
  it('test_describeImportResult_everyOutcome_mentionsEach', () => {
    const message = describeImportResult({
      fileName: 'x.json',
      added: 1,
      duplicates: 2,
      overLimit: 1,
      skippedAccounts: ['Alt.5678']
    })

    expect(message).toBe(
      'Imported 1 session from x.json. 2 sessions already here were kept as they were. 1 older session didn’t fit: ' +
        'each account keeps its newest 50. Skipped accounts not added on this device: Alt.5678.'
    )
  })

  it('test_describeImportResult_nothingNew_saysSo', () => {
    expect(describeImportResult({ fileName: 'x.json', added: 0, duplicates: 0, overLimit: 0, skippedAccounts: [] })).toBe(
      'No new sessions in x.json.'
    )
  })
})
