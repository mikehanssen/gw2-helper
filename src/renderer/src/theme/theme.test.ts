import { afterEach, describe, expect, it, vi } from 'vitest'
import { readStoredPreference, resolveTheme, storePreference } from '@renderer/theme/theme.ts'

function stubWindow(stored: string | null, prefersLight = false) {
  const storage = new Map<string, string>(stored === null ? [] : [['gw-helper.theme', stored]])
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value)
    },
    matchMedia: () => ({ matches: prefersLight })
  })
  return storage
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('readStoredPreference', () => {
  it('test_readStoredPreference_validValue_returnsIt', () => {
    stubWindow('light')
    expect(readStoredPreference()).toBe('light')
  })

  it('test_readStoredPreference_missingOrInvalid_defaultsToDark', () => {
    stubWindow(null)
    expect(readStoredPreference()).toBe('dark')
    stubWindow('sepia')
    expect(readStoredPreference()).toBe('dark')
  })

  it('test_readStoredPreference_storageThrows_defaultsToDark', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('blocked')
        }
      }
    })
    expect(readStoredPreference()).toBe('dark')
  })
})

describe('storePreference', () => {
  it('test_storePreference_value_persists', () => {
    const storage = stubWindow(null)
    storePreference('system')
    expect(storage.get('gw-helper.theme')).toBe('system')
  })
})

describe('resolveTheme', () => {
  it('test_resolveTheme_explicitPreference_returnsIt', () => {
    stubWindow(null, true)
    expect(resolveTheme('dark')).toBe('dark')
    expect(resolveTheme('light')).toBe('light')
  })

  it('test_resolveTheme_system_followsMediaQuery', () => {
    stubWindow(null, true)
    expect(resolveTheme('system')).toBe('light')
    stubWindow(null, false)
    expect(resolveTheme('system')).toBe('dark')
  })
})
