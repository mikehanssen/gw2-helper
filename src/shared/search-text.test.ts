import { describe, expect, it } from 'vitest'
import { matchesQueryWords, normalizeSearchText, toQueryWords } from '@shared/search-text.ts'

describe('normalizeSearchText', () => {
  it('test_normalizeSearchText_accentedMixedCase_lowercasesAndStripsAccents', () => {
    expect(normalizeSearchText('  Énergie Cristalline ')).toBe('energie cristalline')
  })
})

describe('toQueryWords', () => {
  it('test_toQueryWords_blankQuery_returnsEmpty', () => {
    expect(toQueryWords('   ')).toEqual([])
  })

  it('test_toQueryWords_extraWhitespace_splitsIntoNormalizedWords', () => {
    expect(toQueryWords(' Mystic   CLOVER ')).toEqual(['mystic', 'clover'])
  })
})

describe('matchesQueryWords', () => {
  it('test_matchesQueryWords_allWordsPresentInAnyOrder_matches', () => {
    expect(matchesQueryWords('Mystic Clover', ['clover', 'myst'])).toBe(true)
  })

  it('test_matchesQueryWords_missingWord_doesNotMatch', () => {
    expect(matchesQueryWords('Mystic Clover', ['mystic', 'coin'])).toBe(false)
  })

  it('test_matchesQueryWords_noWords_matches', () => {
    expect(matchesQueryWords('Anything', [])).toBe(true)
  })
})
