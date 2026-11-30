import { describe, expect, it } from 'vitest'
import { REQUIRED_PERMISSIONS, apiKeySchema, findMissingPermissions } from '@main/gw2/api-key.ts'
import { VALID_API_KEY } from '@main/test-fixtures.ts'

describe('apiKeySchema', () => {
  it('test_parse_validKeyWithWhitespace_returnsTrimmedKey', () => {
    expect(apiKeySchema.parse(`  ${VALID_API_KEY}\n`)).toBe(VALID_API_KEY)
  })

  it('test_parse_lowercaseKey_isAccepted', () => {
    expect(apiKeySchema.safeParse(VALID_API_KEY.toLowerCase()).success).toBe(true)
  })

  it.each(['', 'not-a-key', VALID_API_KEY.slice(0, 36), `${VALID_API_KEY}X`])(
    'test_parse_malformedKey_%s_isRejected',
    (input) => {
      expect(apiKeySchema.safeParse(input).success).toBe(false)
    }
  )
})

describe('findMissingPermissions', () => {
  it('test_findMissing_fullAccess_returnsEmpty', () => {
    expect(findMissingPermissions([...REQUIRED_PERMISSIONS])).toEqual([])
  })

  it('test_findMissing_partialAccess_listsMissingScopes', () => {
    expect(findMissingPermissions(['account', 'characters'])).toEqual(
      REQUIRED_PERMISSIONS.filter((permission) => permission !== 'account' && permission !== 'characters')
    )
  })
})
