import { describe, expect, it } from 'vitest'
import { formatSpeciesIds, parseArcdpsIni, parseSpeciesIds, patchArcdpsIni } from '@shared/arcdps/ini.ts'

const SAMPLE_INI = [
  '[session]',
  'window_scale=100',
  'boss_encounter_saving=1',
  'boss_encounter_path=',
  '; list of npc character ids to start and stop on (user list)',
  ';boss_encounter_ids_user=',
  '[keys]',
  'hotkey_options=0x54',
  ''
].join('\r\n')

describe('parseSpeciesIds', () => {
  it('test_parseSpeciesIds_mixedHexDecimalAndSeparators_returnsUniqueIds', () => {
    expect(parseSpeciesIds('0x3C4E, 15429;0x3c4e  17194')).toEqual([15438, 15429, 17194])
  })

  it('test_parseSpeciesIds_garbageAndOutOfRange_skipped', () => {
    expect(parseSpeciesIds('abc, -5, 0, 0xFFFFFFFF, 42')).toEqual([42])
  })
})

describe('formatSpeciesIds', () => {
  it('test_formatSpeciesIds_sortsDedupesAndWritesUpperHex', () => {
    expect(formatSpeciesIds([17194, 15438, 15438])).toBe('0x3C4E,0x432A')
  })
})

describe('parseArcdpsIni', () => {
  it('test_parseArcdpsIni_sample_readsLoggingAndEmptyLists', () => {
    expect(parseArcdpsIni(SAMPLE_INI)).toEqual({ isLoggingEnabled: true, logPath: null, userIds: [], ignoreIds: [] })
  })

  it('test_parseArcdpsIni_missingKeys_loggingIsNull', () => {
    expect(parseArcdpsIni('[session]\n').isLoggingEnabled).toBeNull()
  })

  it('test_parseArcdpsIni_commentedKeysIgnored_activeKeysRead', () => {
    const ini = ';boss_encounter_ids_user=0x1\nboss_encounter_ids2=0x3C4E\nboss_encounter_ids_ignore=19697\nboss_encounter_path=D:\\logs'
    expect(parseArcdpsIni(ini)).toEqual({
      isLoggingEnabled: null,
      logPath: 'D:\\logs',
      userIds: [15438],
      ignoreIds: [19697]
    })
  })
})

describe('patchArcdpsIni', () => {
  it('test_patchArcdpsIni_logging_changesOnlyThatLineAndKeepsCrlf', () => {
    const patched = patchArcdpsIni(SAMPLE_INI, { isLoggingEnabled: false })

    expect(patched).toBe(SAMPLE_INI.replace('boss_encounter_saving=1', 'boss_encounter_saving=0'))
  })

  it('test_patchArcdpsIni_userIds_uncommentsTemplateLine', () => {
    const patched = patchArcdpsIni(SAMPLE_INI, { userIds: [19697] })

    expect(patched).toContain('\r\nboss_encounter_ids_user=0x4CF1\r\n')
    expect(patched).not.toContain(';boss_encounter_ids_user')
    expect(parseArcdpsIni(patched).userIds).toEqual([19697])
  })

  it('test_patchArcdpsIni_missingIgnoreKey_insertedAfterLastBossLine', () => {
    const patched = patchArcdpsIni(SAMPLE_INI, { ignoreIds: [15438] })
    const lines = patched.split('\r\n')

    expect(lines.indexOf('boss_encounter_ids_ignore=0x3C4E')).toBe(lines.indexOf(';boss_encounter_ids_user=') + 1)
    expect(patched.endsWith('\r\n')).toBe(true)
  })

  it('test_patchArcdpsIni_existingLegacyUserKey_reusesIt', () => {
    const patched = patchArcdpsIni('boss_encounter_ids2=0x1\n', { userIds: [2] })

    expect(patched).toBe('boss_encounter_ids2=0x2\n')
  })

  it('test_patchArcdpsIni_emptyFile_appendsKeys', () => {
    expect(patchArcdpsIni('', { isLoggingEnabled: true })).toBe('boss_encounter_saving=1\n')
  })
})
