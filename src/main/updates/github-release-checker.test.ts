import { describe, expect, it, vi } from 'vitest'
import { UpdateError, createGithubReleaseChecker } from '@main/updates/github-release-checker.ts'

const RELEASE = {
  tag_name: 'v1.0.0',
  html_url: 'https://github.com/mikehanssen/gw2-helper/releases/tag/v1.0.0',
  draft: false,
  prerelease: false,
  assets: [],
  body: 'ignored'
}

function respond(status: number, body: unknown): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch
}

describe('createGithubReleaseChecker', () => {
  it('test_listReleases_ok_returnsParsedReleasesAndSendsUserAgent', async () => {
    const fetchImpl = respond(200, [RELEASE])

    const releases = await createGithubReleaseChecker({ userAgent: 'GW-Helper/test', fetchImpl }).listReleases()

    const { body: _unusedBody, ...expected } = RELEASE
    expect(releases).toEqual([expected])
    const [url, init] = vi.mocked(fetchImpl).mock.calls[0] ?? []
    expect(url).toBe('https://api.github.com/repos/mikehanssen/gw2-helper/releases?per_page=20')
    expect((init?.headers as Record<string, string>)['User-Agent']).toBe('GW-Helper/test')
  })

  it('test_listReleases_httpError_throwsUpdateError', async () => {
    const checker = createGithubReleaseChecker({ userAgent: 'x', fetchImpl: respond(403, { message: 'rate limit' }) })

    await expect(checker.listReleases()).rejects.toBeInstanceOf(UpdateError)
  })

  it('test_listReleases_unexpectedShape_throws', async () => {
    const checker = createGithubReleaseChecker({ userAgent: 'x', fetchImpl: respond(200, { not: 'a list' }) })

    await expect(checker.listReleases()).rejects.toThrow()
  })
})
