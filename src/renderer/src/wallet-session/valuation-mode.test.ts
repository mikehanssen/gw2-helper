import { describe, expect, it } from 'vitest'
import { DEFAULT_VALUATION_MODE, parseValuationMode } from '@renderer/wallet-session/valuation-mode.ts'

describe('parseValuationMode', () => {
  it('test_parseValuationMode_knownMode_returnsIt', () => {
    expect(parseValuationMode('vendor')).toBe('vendor')
  })

  it('test_parseValuationMode_missingOrUnknown_returnsDefault', () => {
    expect(parseValuationMode(null)).toBe(DEFAULT_VALUATION_MODE)
    expect(parseValuationMode('appraisal')).toBe(DEFAULT_VALUATION_MODE)
  })
})
