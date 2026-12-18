import { describe, expect, it } from 'vitest'
import { formatBoon, formatFightDuration, formatFileSize } from '@renderer/lib/combat-format.ts'

describe('combat-format', () => {
  it('test_formatFightDuration_minutesAndHours', () => {
    expect(formatFightDuration(312_345)).toBe('5:12')
    expect(formatFightDuration(3_725_000)).toBe('1:02:05')
    expect(formatFightDuration(-5)).toBe('0:00')
  })

  it('test_formatFileSize_kbAndMb', () => {
    expect(formatFileSize(10)).toBe('1 KB')
    expect(formatFileSize(2_621_440)).toBe('2.5 MB')
  })

  it('test_formatBoon_stackingVersusUptime', () => {
    expect(formatBoon('might', 24.46)).toBe('24.5')
    expect(formatBoon('quickness', 98.1)).toBe('98%')
    expect(formatBoon('alacrity', null)).toBe('—')
  })
})
