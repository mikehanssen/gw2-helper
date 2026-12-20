import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toSessionsJson } from '@shared/session-transfer.ts'
import { buildWalletSession } from '@shared/session-test-fixtures.ts'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import type { WalletSessionState } from '@shared/wallet-session.ts'
import { createSessionTransferService, MAX_IMPORT_BYTES } from '@main/wallet/session-transfer-service.ts'
import type { OpenTextFile, SaveTextFile } from '@main/wallet/session-transfer-service.ts'

const MINE = { id: 'account-1', name: 'Mine.1234' }
const OTHER = { id: 'account-2', name: 'Alt.5678' }

describe('createSessionTransferService', () => {
  let stored: Map<string, WalletSessionState>
  let saveTextFile: ReturnType<typeof vi.fn<SaveTextFile>>
  let openTextFile: ReturnType<typeof vi.fn<OpenTextFile>>

  beforeEach(() => {
    stored = new Map([[MINE.id, { active: null, history: [buildWalletSession({ id: 'kept' })] }]])
    saveTextFile = vi.fn<SaveTextFile>(async ({ defaultFileName }) => `/Users/test-user/Downloads/${defaultFileName}`)
    openTextFile = vi.fn<OpenTextFile>(async () => null)
  })

  function createService(accounts = [MINE]) {
    return createSessionTransferService({
      accountService: { list: vi.fn(async () => accounts) } as unknown as Parameters<
        typeof createSessionTransferService
      >[0]['accountService'],
      repository: {
        findByAccountId: vi.fn(async (accountId: string) => stored.get(accountId) ?? EMPTY_WALLET_SESSION_STATE),
        update: vi.fn(async (accountId: string, updater: (state: WalletSessionState) => WalletSessionState) => {
          const next = updater(stored.get(accountId) ?? EMPTY_WALLET_SESSION_STATE)
          stored.set(accountId, next)
          return next
        })
      },
      saveTextFile,
      openTextFile,
      now: () => new Date('2026-12-20T10:00:00Z')
    })
  }

  function fileWith(accounts: { accountId: string; accountName: string; ids: string[] }[]): string {
    return toSessionsJson(
      accounts.map(({ accountId, accountName, ids }) => ({
        accountId,
        accountName,
        sessions: ids.map((id) => buildWalletSession({ id }))
      })),
      '2026-12-19T00:00:00.000Z'
    )
  }

  it('test_exportAll_json_writesEveryAccountWithSessions', async () => {
    const result = await createService([MINE, OTHER]).exportAll({ format: 'json', mode: 'instant-sell' })

    expect(result).toEqual({ fileName: 'gw-helper-play-sessions-2026-12-20.json', sessionCount: 1 })
    const content = JSON.parse(saveTextFile.mock.calls[0]?.[0].content ?? '') as { accounts: { accountId: string }[] }
    expect(content.accounts.map((account) => account.accountId)).toEqual([MINE.id])
  })

  it('test_exportAll_noSessions_throwsWithoutDialog', async () => {
    stored.clear()

    await expect(createService().exportAll({ format: 'csv', mode: 'vendor' })).rejects.toThrow('no play sessions')
    expect(saveTextFile).not.toHaveBeenCalled()
  })

  it('test_importFile_cancelled_changesNothing', async () => {
    await expect(createService().importFile()).resolves.toMatchObject({ fileName: null, added: 0 })
    expect(openTextFile).toHaveBeenCalledWith(MAX_IMPORT_BYTES)
  })

  it('test_importFile_knownAndUnknownAccounts_mergesKnownAndReportsSkipped', async () => {
    openTextFile.mockResolvedValue({
      filePath: 'C:\\exports\\sessions.json',
      content: fileWith([
        { accountId: MINE.id, accountName: MINE.name, ids: ['kept', 'new'] },
        { accountId: OTHER.id, accountName: OTHER.name, ids: ['alt'] }
      ])
    })

    const result = await createService().importFile()

    expect(result).toEqual({ fileName: 'sessions.json', added: 1, duplicates: 1, overLimit: 0, skippedAccounts: [OTHER.name] })
    expect(stored.get(MINE.id)?.history.map((session) => session.id).sort()).toEqual(['kept', 'new'])
    expect(stored.has(OTHER.id)).toBe(false)
  })

  it('test_importFile_notJson_throwsReadableError', async () => {
    openTextFile.mockResolvedValue({ filePath: '/tmp/notes.json', content: 'not json' })

    await expect(createService().importFile()).rejects.toThrow('isn’t a GW Helper play sessions export')
  })

  it('test_importFile_tooLarge_throwsWithoutParsing', async () => {
    openTextFile.mockResolvedValue({ filePath: '/tmp/huge.json', content: null })

    await expect(createService().importFile()).rejects.toThrow('too large')
  })
})
