import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountNotFoundError, createFileAccountRepository } from '@main/accounts/account-repository.ts'
import { buildStoredAccount } from '@main/test-fixtures.ts'

describe('createFileAccountRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'nested', 'accounts.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_findAll_missingFile_returnsEmpty', async () => {
    await expect(createFileAccountRepository(filePath).findAll()).resolves.toEqual([])
  })

  it('test_create_newAccount_persistsAcrossInstances', async () => {
    const account = buildStoredAccount()
    await createFileAccountRepository(filePath).create(account)

    await expect(createFileAccountRepository(filePath).findById(account.id)).resolves.toEqual(account)
  })

  it('test_create_writesOwnerOnlyFile', async () => {
    await createFileAccountRepository(filePath).create(buildStoredAccount())

    expect((await stat(filePath)).mode & 0o777).toBe(0o600)
  })

  it('test_create_duplicateId_throws', async () => {
    const repository = createFileAccountRepository(filePath)
    await repository.create(buildStoredAccount())

    await expect(repository.create(buildStoredAccount())).rejects.toThrow(/already exists/)
  })

  it('test_update_existingAccount_replacesRecord', async () => {
    const repository = createFileAccountRepository(filePath)
    await repository.create(buildStoredAccount())
    await repository.create(buildStoredAccount({ id: 'account-guid-2' }))

    await repository.update('account-guid-1', (current) => ({ ...current, name: 'Renamed.5678' }))

    expect((await repository.findAll()).map((account) => account.name)).toEqual(['Renamed.5678', 'Test User.1234'])
  })

  it('test_update_unknownAccount_throws', async () => {
    await expect(
      createFileAccountRepository(filePath).update('missing', (current) => current)
    ).rejects.toBeInstanceOf(AccountNotFoundError)
  })

  it('test_delete_existingAndUnknown_reportsWhetherDeleted', async () => {
    const repository = createFileAccountRepository(filePath)
    await repository.create(buildStoredAccount())

    await expect(repository.delete('account-guid-1')).resolves.toBe(true)
    await expect(repository.delete('account-guid-1')).resolves.toBe(false)
    expect(JSON.parse(await readFile(filePath, 'utf8')).accounts).toEqual([])
  })

  it('test_findAll_returnedArrayMutation_doesNotAffectStore', async () => {
    const repository = createFileAccountRepository(filePath)
    await repository.create(buildStoredAccount())

    ;(await repository.findAll()).pop()

    await expect(repository.findAll()).resolves.toHaveLength(1)
  })

  it('test_create_concurrentDifferentAccounts_keepsBoth', async () => {
    const repository = createFileAccountRepository(filePath)

    await Promise.all([
      repository.create(buildStoredAccount({ id: 'a' })),
      repository.create(buildStoredAccount({ id: 'b' })),
      repository.create(buildStoredAccount({ id: 'c' }))
    ])

    const persisted = await createFileAccountRepository(filePath).findAll()
    expect(persisted.map((account) => account.id).sort()).toEqual(['a', 'b', 'c'])
  })

  it('test_upsert_newThenExisting_createsThenUpdates', async () => {
    const repository = createFileAccountRepository(filePath)

    await repository.upsert('account-guid-1', (current) => current ?? buildStoredAccount())
    await repository.upsert('account-guid-1', (current) => ({ ...buildStoredAccount(), addedAt: current?.addedAt ?? 'x', name: 'New.1' }))

    await expect(repository.findAll()).resolves.toEqual([buildStoredAccount({ name: 'New.1' })])
  })

  it('test_update_updaterChangesId_throws', async () => {
    const repository = createFileAccountRepository(filePath)
    await repository.create(buildStoredAccount())

    await expect(repository.update('account-guid-1', (current) => ({ ...current, id: 'other' }))).rejects.toThrow(
      /changed account id/
    )
  })

  it('test_findAll_corruptFile_quarantinesAndReturnsEmpty', async () => {
    const corruptPath = join(directory, 'accounts.json')
    await writeFile(corruptPath, '{ not json')

    await expect(createFileAccountRepository(corruptPath).findAll()).resolves.toEqual([])
    expect((await readdir(directory)).some((name) => name.startsWith('accounts.json.corrupt-'))).toBe(true)
  })
})
