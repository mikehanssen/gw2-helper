import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { EMPTY_WALLET_SESSION_STATE } from '@shared/wallet-session.ts'
import { createFileWalletSessionRepository } from '@main/wallet/wallet-session-repository.ts'

const ACTIVE = { id: 's1', startedAt: '2026-12-18T10:00:00.000Z', startBalances: { '1': 100 }, startItems: null }

describe('createFileWalletSessionRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'wallet-sessions.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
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
    const { startItems: _startItems, ...legacyActive } = ACTIVE
    const legacySession = { id: 'old', startedAt: ACTIVE.startedAt, endedAt: ACTIVE.startedAt, changes: [] }
    await writeFile(
      filePath,
      JSON.stringify({ version: 1, accounts: { a: { active: legacyActive, history: [legacySession] } } })
    )

    await expect(createFileWalletSessionRepository(filePath).findByAccountId('a')).resolves.toEqual({
      active: ACTIVE,
      history: [{ ...legacySession, itemChanges: null }]
    })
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
