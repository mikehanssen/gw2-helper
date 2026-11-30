import { describe, expect, it } from 'vitest'
import { AccountError } from '@main/accounts/account-service.ts'
import { Gw2ApiError } from '@main/gw2/gw2-client.ts'
import { toIpcResult } from '@main/ipc/to-ipc-result.ts'

describe('toIpcResult', () => {
  it('test_toIpcResult_success_wrapsData', async () => {
    await expect(toIpcResult('op', async () => 42)).resolves.toEqual({ success: true, data: 42, error: null })
  })

  it('test_toIpcResult_accountError_exposesMessage', async () => {
    const result = await toIpcResult('op', async () => {
      throw new AccountError('Account not found.')
    })
    expect(result).toEqual({ success: false, data: null, error: 'Account not found.' })
  })

  it.each([400, 401, 403])('test_toIpcResult_gw2Status%i_returnsKeyRejectedMessage', async (status) => {
    const result = await toIpcResult('op', async () => {
      throw new Gw2ApiError('invalid key', status)
    })
    expect(result.error).toMatch(/rejected this key/)
  })

  it('test_toIpcResult_gw2ServerError_hidesUpstreamText', async () => {
    const result = await toIpcResult('op', async () => {
      throw new Gw2ApiError('<script>upstream</script>', 503)
    })
    expect(result.error).toBe('The Guild Wars 2 API returned an error (HTTP 503).')
  })

  it('test_toIpcResult_unexpectedError_hidesInternalMessage', async () => {
    const result = await toIpcResult('op', async () => {
      throw new Error('ENOENT /secret/path')
    })
    expect(result.error).toBe('Something went wrong. Please try again.')
  })
})
