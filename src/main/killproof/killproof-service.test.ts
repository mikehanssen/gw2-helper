import { describe, expect, it, vi } from 'vitest'
import {
  KillproofError,
  buildProfileUrl,
  createKillproofService,
  toIsoTimestamp,
  toKillproofProfile
} from '@main/killproof/killproof-service.ts'

const START = new Date('2026-12-03T08:00:00.000Z')
const ACCOUNT_NAME = 'test-user.1234'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const PROFILE_BODY = {
  account_name: ACCOUNT_NAME,
  kpid: 'abc',
  proof_url: 'https://killproof.me/proof/abc',
  last_refresh: '2026-12-02T22:15:22',
  killproofs: [{ id: 77302, name: 'Legendary Insight', amount: 42 }],
  tokens: [{ id: '77705', name: 'Vale Guardian Fragment', amount: 3 }],
  coffers: null,
  titles: [{ id: 230, name: 'The Eternal', mode: 'raid' }],
  linked: [],
  linked_totals: null
}

// A Response body can be read once, so each call gets a fresh one.
function buildService(fetchMock = vi.fn<typeof fetch>(async () => jsonResponse(PROFILE_BODY))) {
  let now = START
  const getAccountName = vi.fn(async () => ACCOUNT_NAME)
  const service = createKillproofService({ getAccountName, fetchImpl: fetchMock, now: () => now })
  return { service, fetchMock, advance: (ms: number) => (now = new Date(now.getTime() + ms)) }
}

describe('buildProfileUrl', () => {
  it('test_buildProfileUrl_accountNameIsEncodedPathSegmentOnKillproofOrigin', () => {
    const url = new URL(buildProfileUrl('evil/../name?x=1#y.1234'))

    expect(url.origin).toBe('https://killproof.me')
    expect(url.pathname).toBe('/api/kp/evil%2F..%2Fname%3Fx%3D1%23y.1234')
    expect(url.searchParams.get('lang')).toBe('en')
  })
})

describe('toIsoTimestamp', () => {
  it('test_toIsoTimestamp_withoutOffset_treatedAsUtc', () => {
    expect(toIsoTimestamp('2026-12-02T22:15:22')).toBe('2026-12-02T22:15:22.000Z')
  })

  it('test_toIsoTimestamp_invalidOrMissing_returnsNull', () => {
    expect(toIsoTimestamp('not a date')).toBeNull()
    expect(toIsoTimestamp(null)).toBeNull()
  })
})

describe('toKillproofProfile', () => {
  it('test_toKillproofProfile_nullListsBecomeEmptyAndStringIdsAreNumbers', () => {
    const profile = toKillproofProfile(PROFILE_BODY, START.toISOString())

    expect(profile).toMatchObject({ status: 'found', accountName: ACCOUNT_NAME, kpId: 'abc', linked: null })
    if (profile.status !== 'found') throw new Error('expected found')
    expect(profile.own.coffers).toEqual([])
    expect(profile.own.tokens[0]?.id).toBe(77705)
    expect(profile.lastRefresh).toBe('2026-12-02T22:15:22.000Z')
  })

  it('test_toKillproofProfile_foreignProofUrl_fallsBackToKillproofPage', () => {
    const profile = toKillproofProfile({ ...PROFILE_BODY, proof_url: 'https://evil.example/abc' }, START.toISOString())

    expect(profile.status === 'found' && profile.proofUrl).toBe('https://killproof.me/proof/abc')
  })

  it('test_toKillproofProfile_withLinkedAccounts_includesLinkedTotals', () => {
    const profile = toKillproofProfile(
      {
        ...PROFILE_BODY,
        linked: [{ account_name: 'example-alt.5678', kpid: 'def' }],
        linked_totals: { killproofs: [{ id: 77302, name: 'Legendary Insight', amount: 50 }], tokens: [], coffers: [], titles: [] }
      },
      START.toISOString()
    )

    expect(profile.status === 'found' && profile.linked).toEqual({
      accounts: [{ accountName: 'example-alt.5678', kpId: 'def' }],
      totals: { killproofs: [{ id: 77302, name: 'Legendary Insight', amount: 50 }], tokens: [], coffers: [], titles: [] }
    })
  })

  it('test_toKillproofProfile_malformedBody_throws', () => {
    expect(() => toKillproofProfile({ unexpected: true }, START.toISOString())).toThrow(KillproofError)
  })
})

describe('createKillproofService', () => {
  it('test_getProfile_success_requestsAccountByName', async () => {
    const { service, fetchMock } = buildService()

    const profile = await service.getProfile('a')

    expect(profile.status).toBe('found')
    expect(fetchMock.mock.calls[0]?.[0]).toBe(buildProfileUrl(ACCOUNT_NAME))
  })

  it('test_getProfile_notFound_returnsNotFoundStatus', async () => {
    const { service } = buildService(vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ error: 'Account not found' }, 404)))

    await expect(service.getProfile('a')).resolves.toEqual({
      status: 'not-found',
      fetchedAt: START.toISOString(),
      accountName: ACCOUNT_NAME
    })
  })

  it('test_getProfile_serverError_throws', async () => {
    const { service } = buildService(vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 500)))

    await expect(service.getProfile('a')).rejects.toThrow('HTTP 500')
  })

  it('test_getProfile_networkFailure_throwsFriendlyError', async () => {
    const { service } = buildService(vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed')))

    await expect(service.getProfile('a')).rejects.toThrow('Could not reach killproof.me')
  })

  it('test_getProfile_withinTtl_isCachedUnlessForced', async () => {
    const { service, fetchMock } = buildService()

    await service.getProfile('a')
    await service.getProfile('a')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await service.getProfile('a', { force: true })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('test_getProfile_afterTtl_refetches', async () => {
    const { service, fetchMock, advance } = buildService()

    await service.getProfile('a')
    advance(11 * 60 * 1000)
    await service.getProfile('a')

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
