import { describe, expect, it, vi } from 'vitest'
import { DpsReportError, createDpsReportClient, toCanonicalPermalink } from '@main/combat-logs/dps-report-client.ts'

const NOW = new Date('2026-12-18T20:00:00.000Z')
const UPLOAD_BODY = {
  id: 'abcd-20261218-201512_vg',
  permalink: 'https://b.dps.report/abcd-20261218-201512_vg',
  error: null,
  evtc: { bossId: 15438 },
  encounter: { success: true, duration: 312, bossId: 15438, boss: 'Vale Guardian', isCm: false }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('toCanonicalPermalink', () => {
  it('test_toCanonicalPermalink_mirror_rewrittenToMainOrigin', () => {
    expect(toCanonicalPermalink('https://b.dps.report/abc_vg')).toBe('https://dps.report/abc_vg')
  })

  it('test_toCanonicalPermalink_foreignHost_rejected', () => {
    expect(() => toCanonicalPermalink('https://dps.report.example.com/abc')).toThrow(DpsReportError)
    expect(() => toCanonicalPermalink('javascript:alert(1)')).toThrow(DpsReportError)
  })
})

const FILE = { fileName: '20261218-201512.zevtc', content: new TextEncoder().encode('EVTC') }

describe('createDpsReportClient', () => {
  function buildClient(response: () => Response) {
    const fetchMock = vi.fn<typeof fetch>(async () => response())
    return { client: createDpsReportClient({ userAgent: 'test', fetchImpl: fetchMock, now: () => NOW }), fetchMock }
  }

  it('test_upload_success_returnsMappedUploadAndSendsParams', async () => {
    const { client, fetchMock } = buildClient(() => jsonResponse(UPLOAD_BODY))

    await expect(client.upload({ ...FILE, userToken: 'token-123', anonymous: false })).resolves.toEqual({
      id: UPLOAD_BODY.id,
      permalink: 'https://dps.report/abcd-20261218-201512_vg',
      bossName: 'Vale Guardian',
      bossId: 15438,
      isCm: false,
      isSuccess: true,
      durationMs: 312_000,
      uploadedAt: NOW.toISOString()
    })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    const params = new URL(String(url)).searchParams
    expect(params.get('json')).toBe('1')
    expect(params.get('generator')).toBe('ei')
    expect(params.get('userToken')).toBe('token-123')
    expect(init?.method).toBe('POST')
    expect((init?.body as FormData).get('file')).toBeInstanceOf(Blob)
  })

  it('test_upload_rateLimited_throwsFriendlyError', async () => {
    const { client } = buildClient(() => jsonResponse({ error: 'slow down', rateLimited: true }, 429))

    await expect(client.upload({ ...FILE, userToken: null, anonymous: false })).rejects.toMatchObject({
      isRateLimited: true
    })
  })

  it('test_upload_malformedBody_throwsDpsReportError', async () => {
    const { client } = buildClient(() => jsonResponse({ nope: true }))

    await expect(client.upload({ ...FILE, userToken: null, anonymous: true })).rejects.toBeInstanceOf(DpsReportError)
  })

  it('test_getUserToken_returnsToken', async () => {
    const { client } = buildClient(() => jsonResponse({ userToken: 'abc' }))

    await expect(client.getUserToken()).resolves.toBe('abc')
  })

  it('test_getJson_networkFailure_throwsDpsReportError', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new TypeError('fetch failed')
    })
    const client = createDpsReportClient({ userAgent: 'test', fetchImpl: fetchMock })

    await expect(client.getJson('abc')).rejects.toThrow('Could not reach dps.report')
  })
})
