import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AccountRepository } from '@main/accounts/account-repository.ts'
import { createFileAccountRepository } from '@main/accounts/account-repository.ts'
import { AccountError, createAccountService } from '@main/accounts/account-service.ts'
import { Gw2ApiError, Gw2NetworkError } from '@main/gw2/gw2-client.ts'
import {
  VALID_API_KEY,
  buildGw2Account,
  buildGw2Client,
  buildTokenInfo,
  createTempDirectory,
  fakeCipher,
  removeTempDirectory
} from '@main/test-fixtures.ts'

const FIXED_NOW = new Date('2026-11-30T12:00:00.000Z')

describe('createAccountService', () => {
  let directory: string
  let repository: AccountRepository

  beforeEach(async () => {
    directory = await createTempDirectory()
    repository = createFileAccountRepository(join(directory, 'accounts.json'))
  })

  afterEach(async () => {
    await removeTempDirectory(directory)
  })

  function buildService(gw2Client = buildGw2Client()) {
    return createAccountService({ repository, gw2Client, cipher: fakeCipher, now: () => FIXED_NOW })
  }

  it('test_add_fullAccessKey_storesEncryptedKeyAndReturnsSummaryWithoutKey', async () => {
    const summary = await buildService().add(VALID_API_KEY)

    expect(summary).toMatchObject({ id: 'account-guid-1', name: 'Test User.1234', addedAt: FIXED_NOW.toISOString() })
    expect(summary).not.toHaveProperty('encryptedApiKey')
    expect((await repository.findById(summary.id))?.encryptedApiKey).toBe(`enc:${VALID_API_KEY}`)
  })

  it('test_add_malformedKey_throwsWithoutCallingApi', async () => {
    let apiCalls = 0
    const service = buildService(
      buildGw2Client({
        getTokenInfo: async () => {
          apiCalls += 1
          return buildTokenInfo()
        }
      })
    )

    await expect(service.add('not-a-key')).rejects.toBeInstanceOf(AccountError)
    expect(apiCalls).toBe(0)
  })

  it('test_add_partialPermissions_rejectsAndStoresNothing', async () => {
    const service = buildService(
      buildGw2Client({ getTokenInfo: async () => buildTokenInfo({ permissions: ['account'] }) })
    )

    await expect(service.add(VALID_API_KEY)).rejects.toThrow(/not full access.*wallet/)
    await expect(repository.findAll()).resolves.toEqual([])
  })

  it('test_add_sameAccountTwice_rotatesKeyWithoutDuplicating', async () => {
    const service = buildService()
    await service.add(VALID_API_KEY)
    const rotatedKey = VALID_API_KEY.replace('00000000', 'FFFFFFFF')

    await service.add(rotatedKey)

    const accounts = await repository.findAll()
    expect(accounts).toHaveLength(1)
    expect(accounts[0]?.encryptedApiKey).toBe(`enc:${rotatedKey}`)
  })

  it('test_add_multipleAccounts_keepsAll', async () => {
    await buildService().add(VALID_API_KEY)
    await buildService(
      buildGw2Client({ getAccount: async () => ({ ...(await buildGw2Client().getAccount('')), id: 'account-guid-2' }) })
    ).add(VALID_API_KEY)

    await expect(buildService().list()).resolves.toHaveLength(2)
  })

  it('test_login_validStoredKey_updatesLastUsedAt', async () => {
    const service = buildService()
    const { id } = await service.add(VALID_API_KEY)

    await expect(service.login(id)).resolves.toMatchObject({
      account: { lastUsedAt: FIXED_NOW.toISOString() },
      isOffline: false
    })
  })

  it('test_login_networkFailureAfterEarlierLogin_returnsOfflineSession', async () => {
    const online = buildService()
    const { id } = await online.add(VALID_API_KEY)
    await online.login(id)
    const offline = buildService(
      buildGw2Client({
        getTokenInfo: async () => {
          throw new Gw2NetworkError()
        }
      })
    )

    await expect(offline.login(id)).resolves.toMatchObject({ account: { id }, isOffline: true })
  })

  it('test_login_apiOutageAfterEarlierLogin_returnsOfflineSession', async () => {
    const online = buildService()
    const { id } = await online.add(VALID_API_KEY)
    await online.login(id)
    const outage = buildService(
      buildGw2Client({
        getAccount: async () => {
          throw new Gw2ApiError('Service unavailable', 503)
        }
      })
    )

    await expect(outage.login(id)).resolves.toMatchObject({ isOffline: true })
  })

  it('test_login_networkFailureNeverLoggedIn_throws', async () => {
    const { id } = await buildService().add(VALID_API_KEY)
    const offline = buildService(
      buildGw2Client({
        getTokenInfo: async () => {
          throw new Gw2NetworkError()
        }
      })
    )

    await expect(offline.login(id)).rejects.toBeInstanceOf(Gw2NetworkError)
  })

  it('test_login_revokedKey_propagatesApiError', async () => {
    const online = buildService()
    const { id } = await online.add(VALID_API_KEY)
    await online.login(id)
    const service = buildService(
      buildGw2Client({
        getTokenInfo: async () => {
          throw new Gw2ApiError('Invalid access token', 401)
        }
      })
    )

    await expect(service.login(id)).rejects.toMatchObject({ status: 401 })
  })

  it('test_getLastLoggedInAccountId_afterLoginAndRemove_tracksCurrentAccount', async () => {
    const service = buildService()
    const { id } = await service.add(VALID_API_KEY)
    expect(service.getLastLoggedInAccountId()).toBeNull()

    await service.login(id)
    expect(service.getLastLoggedInAccountId()).toBe(id)

    await service.remove(id)
    expect(service.getLastLoggedInAccountId()).toBeNull()
  })

  it('test_login_unknownAccount_throwsAccountError', async () => {
    await expect(buildService().login('missing')).rejects.toBeInstanceOf(AccountError)
  })

  it('test_remove_unknownAccount_throwsAccountError', async () => {
    await expect(buildService().remove('missing')).rejects.toBeInstanceOf(AccountError)
  })

  it('test_login_keyRotatedDuringRequest_keepsNewKey', async () => {
    const { id } = await buildService().add(VALID_API_KEY)
    const rotatedKey = VALID_API_KEY.replace('00000000', 'FFFFFFFF')
    const service = buildService(
      buildGw2Client({
        getAccount: async () => {
          await buildService().add(rotatedKey)
          return buildGw2Account()
        }
      })
    )

    await service.login(id)

    expect((await repository.findById(id))?.encryptedApiKey).toBe(`enc:${rotatedKey}`)
  })

  it('test_getApiKey_storedAccount_returnsDecryptedKey', async () => {
    const service = buildService()
    const { id } = await service.add(VALID_API_KEY)

    await expect(service.getApiKey(id)).resolves.toBe(VALID_API_KEY)
  })

  it('test_getApiKey_unknownAccount_throwsAccountError', async () => {
    await expect(buildService().getApiKey('missing')).rejects.toBeInstanceOf(AccountError)
  })

  it('test_remove_existingAccount_callsOnRemoved', async () => {
    const removed: string[] = []
    const service = createAccountService({
      repository,
      gw2Client: buildGw2Client(),
      cipher: fakeCipher,
      onRemoved: async (accountId) => {
        removed.push(accountId)
      }
    })
    const { id } = await service.add(VALID_API_KEY)

    await service.remove(id)

    expect(removed).toEqual([id])
  })
})
