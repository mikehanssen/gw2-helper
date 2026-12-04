import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_STARRED_TRINKETS,
  parseStarredTrinkets,
  readStoredStarredTrinkets,
  storeStarredTrinkets,
  withStarred
} from '@renderer/navigation/starred-trinkets.ts'

function stubStorage(initial: Readonly<Record<string, string>> = {}) {
  const storage = new Map<string, string>(Object.entries(initial))
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value)
    }
  })
  return storage
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('parseStarredTrinkets', () => {
  it('test_parseStarredTrinkets_missing_defaultsToNone', () => {
    expect(parseStarredTrinkets(null)).toEqual(DEFAULT_STARRED_TRINKETS)
  })

  it('test_parseStarredTrinkets_validValue_returnsInTrinketOrder', () => {
    expect(parseStarredTrinkets('["vision","aurora"]')).toEqual(['aurora', 'vision'])
  })

  it('test_parseStarredTrinkets_unknownAndDuplicateIds_dropsThem', () => {
    expect(parseStarredTrinkets('["aurora","not-a-trinket",3,"aurora"]')).toEqual(['aurora'])
  })

  it('test_parseStarredTrinkets_notAnArray_defaultsToNone', () => {
    expect(parseStarredTrinkets('{"aurora":true}')).toEqual(DEFAULT_STARRED_TRINKETS)
  })

  it('test_parseStarredTrinkets_invalidJson_defaultsToNone', () => {
    expect(parseStarredTrinkets('{not json')).toEqual(DEFAULT_STARRED_TRINKETS)
  })
})

describe('withStarred', () => {
  it('test_withStarred_star_addsInTrinketOrder', () => {
    expect(withStarred(['vision'], 'aurora', true)).toEqual(['aurora', 'vision'])
  })

  it('test_withStarred_unstar_removesIt', () => {
    expect(withStarred(['aurora', 'vision'], 'aurora', false)).toEqual(['vision'])
  })

  it('test_withStarred_starTwice_keepsOneEntry', () => {
    expect(withStarred(['aurora'], 'aurora', true)).toEqual(['aurora'])
  })
})

describe('stored starred trinkets', () => {
  it('test_storeStarredTrinkets_thenRead_roundTrips', () => {
    stubStorage()
    storeStarredTrinkets(['conflux', 'aurora'])
    expect(readStoredStarredTrinkets()).toEqual(['aurora', 'conflux'])
  })

  it('test_readStoredStarredTrinkets_storageThrows_defaultsToNone', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('blocked')
        }
      }
    })
    expect(readStoredStarredTrinkets()).toEqual(DEFAULT_STARRED_TRINKETS)
  })
})
