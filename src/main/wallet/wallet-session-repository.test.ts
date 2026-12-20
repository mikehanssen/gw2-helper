import { stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import { createFileWalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'
import { createTempDirectory, removeTempDirectory } from '@main/test-fixtures.ts'
import { buildActiveSession, buildWalletSession } from '@shared/session-test-fixtures.ts'

const ACTIVE = buildActiveSession({ id: 's1', startBalances: { '1': 100 } })

describe('createFileWalletSessionRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await createTempDirectory()
    filePath = join(directory, 'wallet-sessions.json')
  })

  afterEach(async () => {
    await removeTempDirectory(directory)
  })

  it('test_findByAccountId_unknownAccount_returnsEmptyState', async () => {
    await expect(createFileWalletSessionRepository(filePath).findByAccountId('a')).resolves.toEqual(
      EMPTY_WALLET_SESSION_STATE
    )
  })

  it('test_update_persistsAcrossInstancesWithOwnerOnlyMode', async () => {
    await createFileWalletSessionRepository(filePath).update('a', (state) => ({ ...state, active: ACTIVE }))

    await expect(createFileWalletSessionRepository(filePath).findByAccountId('a')).resolves.toEqual({
      active: ACTIVE,
      history: []
    })
    expect((await stat(filePath)).mode & 0o777).toBe(0o600)
  })

  it('test_update_invalidBalance_throwsAndKeepsStore', async () => {
    const repository = createFileWalletSessionRepository(filePath)

    await expect(
      repository.update('a', (state) => ({ ...state, active: { ...ACTIVE, startBalances: { '1': -5 } } }))
    ).rejects.toThrow()
    await expect(repository.findByAccountId('a')).resolves.toEqual(EMPTY_WALLET_SESSION_STATE)
  })

  it('test_findByAccountId_storeWithoutItemFields_defaultsToUntracked', async () => {
    const legacyActive = { id: ACTIVE.id, startedAt: ACTIVE.startedAt, startBalances: ACTIVE.startBalances }
    const legacySession = { id: 'old', startedAt: ACTIVE.startedAt, endedAt: ACTIVE.startedAt, changes: [] }
    await writeFile(
      filePath,
      JSON.stringify({ version: 1, accounts: { a: { active: legacyActive, history: [legacySession] } } })
    )

    await expect(createFileWalletSessionRepository(filePath).findByAccountId('a')).resolves.toEqual({
      active: ACTIVE,
      history: [buildWalletSession(legacySession)]
    })
  })

  it('test_findByAccountId_sessionWithoutTradingPostParts_defaultsThemEmpty', async () => {
    const itemChanges = { inventory: [], materials: [] }
    const session = { id: 'old', startedAt: ACTIVE.startedAt, endedAt: ACTIVE.startedAt, changes: [], itemChanges }
    const active = { ...ACTIVE, startItems: { inventory: { '1': 2 }, materials: {} } }
    await writeFile(filePath, JSON.stringify({ version: 1, accounts: { a: { active, history: [session] } } }))

    const state = await createFileWalletSessionRepository(filePath).findByAccountId('a')

    expect(state.active?.startItems).toEqual({ inventory: { '1': 2 }, materials: {}, delivery: {}, listings: {} })
    expect(state.history[0]?.itemChanges).toEqual({ ...itemChanges, delivery: [], listings: [] })
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileWalletSessionRepository(filePath)
    await repository.update('a', (state) => ({ ...state, active: ACTIVE }))
    await repository.update('b', (state) => ({ ...state, active: ACTIVE }))

    await repository.delete('a')

    await expect(repository.findByAccountId('a')).resolves.toEqual(EMPTY_WALLET_SESSION_STATE)
    await expect(repository.findByAccountId('b')).resolves.toEqual({ active: ACTIVE, history: [] })
  })
})
