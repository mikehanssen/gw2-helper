import { describe, expect, it } from 'vitest'
import { parseHideLooted } from '@renderer/event-timers/hide-looted.ts'

describe('parseHideLooted', () => {
  it('test_parseHideLooted_storedTrue_returnsTrue', () => {
    expect(parseHideLooted('true')).toBe(true)
  })

  it('test_parseHideLooted_missingOrCorrupt_returnsFalse', () => {
    expect(parseHideLooted(null)).toBe(false)
    expect(parseHideLooted('{oops')).toBe(false)
  })
})
