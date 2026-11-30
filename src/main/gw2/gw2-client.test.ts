import { describe, expect, it, vi } from 'vitest'
import { Gw2ApiError, createGw2Client } from '@main/gw2/gw2-client.ts'
import { VALID_API_KEY, buildGw2Account, buildTokenInfo } from '@main/test-fixtures.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('createGw2Client', () => {
  it('test_getTokenInfo_success_sendsBearerHeaderAndParsesBody', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(buildTokenInfo()))
    const client = createGw2Client(fetchMock)

    await expect(client.getTokenInfo(VALID_API_KEY)).resolves.toEqual(buildTokenInfo())

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.guildwars2.com/v2/tokeninfo')
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${VALID_API_KEY}`)
  })

  it('test_getAccount_extraFields_areStripped', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ ...buildGw2Account(), age: 123 }))

    await expect(createGw2Client(fetchMock).getAccount(VALID_API_KEY)).resolves.toEqual(buildGw2Account())
  })

  it('test_getTokenInfo_unauthorized_throwsWithApiMessageAndStatus', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ text: 'Invalid access token' }, 401))

    await expect(createGw2Client(fetchMock).getTokenInfo(VALID_API_KEY)).rejects.toMatchObject({
      name: 'Gw2ApiError',
      message: 'Invalid access token',
      status: 401
    })
  })

  it('test_getAccount_malformedBody_throwsGw2ApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ id: 42 }))

    await expect(createGw2Client(fetchMock).getAccount(VALID_API_KEY)).rejects.toBeInstanceOf(Gw2ApiError)
  })

  it('test_getAccount_nonJsonBody_throwsGw2ApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response('<html>maintenance</html>', { status: 200 }))

    await expect(createGw2Client(fetchMock).getAccount(VALID_API_KEY)).rejects.toBeInstanceOf(Gw2ApiError)
  })

  it('test_getTokenInfo_networkFailure_throwsWithNullStatus', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'))

    await expect(createGw2Client(fetchMock).getTokenInfo(VALID_API_KEY)).rejects.toMatchObject({ status: null })
  })
})
