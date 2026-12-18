import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_GOAL_VISIBILITY,
  parseGoalVisibility,
  readStoredGoalVisibility,
  storeGoalVisibility
} from '@renderer/navigation/goal-visibility.ts'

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

describe('parseGoalVisibility', () => {
  it('test_parseGoalVisibility_missing_defaultsToAllVisible', () => {
    expect(parseGoalVisibility(null)).toEqual(DEFAULT_GOAL_VISIBILITY)
  })

  it('test_parseGoalVisibility_validValue_returnsIt', () => {
    expect(parseGoalVisibility('{"armor":false,"trinket":true}')).toEqual({ armor: false, trinket: true, mount: true })
  })

  it('test_parseGoalVisibility_partialOrInvalidKinds_fillsDefaults', () => {
    expect(parseGoalVisibility('{"trinket":false,"armor":"no"}')).toEqual({ armor: true, trinket: false, mount: true })
  })

  it('test_parseGoalVisibility_malformedJson_defaultsToAllVisible', () => {
    expect(parseGoalVisibility('{nope')).toEqual(DEFAULT_GOAL_VISIBILITY)
    expect(parseGoalVisibility('null')).toEqual(DEFAULT_GOAL_VISIBILITY)
  })
})

describe('stored goal visibility', () => {
  it('test_storeGoalVisibility_thenRead_roundTrips', () => {
    stubStorage()
    storeGoalVisibility({ armor: true, trinket: false, mount: true })
    expect(readStoredGoalVisibility()).toEqual({ armor: true, trinket: false, mount: true })
  })

  it('test_readStoredGoalVisibility_storageThrows_defaultsToAllVisible', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('blocked')
        }
      }
    })
    expect(readStoredGoalVisibility()).toEqual(DEFAULT_GOAL_VISIBILITY)
  })

  it('test_storeGoalVisibility_storageThrows_doesNotThrow', () => {
    vi.stubGlobal('window', {
      localStorage: {
        setItem: () => {
          throw new Error('blocked')
        }
      }
    })
    expect(() => storeGoalVisibility(DEFAULT_GOAL_VISIBILITY)).not.toThrow()
  })
})
