import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearRememberedAccountId,
  readRememberedAccountId,
  storeRememberedAccountId
} from '@renderer/session/remembered-account.ts'

const KEY = 'gw-helper.remembered-account'

function stubWindow(stored: string | null) {
  const storage = new Map<string, string>(stored === null ? [] : [[KEY, stored]])
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key)
    }
  })
  return storage
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('readRememberedAccountId', () => {
  it('test_readRememberedAccountId_storedId_returnsIt', () => {
    stubWindow('account-1')
    expect(readRememberedAccountId()).toBe('account-1')
  })

  it('test_readRememberedAccountId_missingOrEmpty_returnsNull', () => {
    stubWindow(null)
    expect(readRememberedAccountId()).toBeNull()
    stubWindow('')
    expect(readRememberedAccountId()).toBeNull()
  })

  it('test_readRememberedAccountId_storageThrows_returnsNull', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('blocked')
        }
      }
    })
    expect(readRememberedAccountId()).toBeNull()
  })
})

describe('storeRememberedAccountId', () => {
  it('test_storeRememberedAccountId_id_persists', () => {
    const storage = stubWindow(null)
    storeRememberedAccountId('account-2')
    expect(storage.get(KEY)).toBe('account-2')
  })
})

describe('clearRememberedAccountId', () => {
  it('test_clearRememberedAccountId_storedId_removesIt', () => {
    const storage = stubWindow('account-1')
    clearRememberedAccountId()
    expect(storage.has(KEY)).toBe(false)
  })
})
