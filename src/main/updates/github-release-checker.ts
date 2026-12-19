import { z } from 'zod'
import { GITHUB_REPO } from '@shared/updates.ts'
import { githubReleaseSchema } from '@main/updates/release-selection.ts'
import type { GithubRelease } from '@main/updates/release-selection.ts'
import { DEFAULT_REQUEST_TIMEOUT_MS } from '@main/http/defaults.ts'

const REQUEST_TIMEOUT_MS = DEFAULT_REQUEST_TIMEOUT_MS
/** The newest releases are listed first; 20 covers several betas between stable versions. */
const RELEASES_PER_PAGE = 20
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO.owner}/${GITHUB_REPO.repo}/releases?per_page=${RELEASES_PER_PAGE}`

const releasesResponseSchema = z.array(githubReleaseSchema)

export class UpdateError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UpdateError'
  }
}

export interface GithubReleaseChecker {
  /** Published releases, newest first. Unauthenticated: GitHub allows 60 requests per hour per IP. */
  listReleases: () => Promise<GithubRelease[]>
}

interface GithubReleaseCheckerDeps {
  userAgent: string
  fetchImpl?: typeof fetch
}

export function createGithubReleaseChecker({
  userAgent,
  fetchImpl = fetch
}: Readonly<GithubReleaseCheckerDeps>): GithubReleaseChecker {
  return {
    listReleases: async () => {
      const response = await fetchImpl(RELEASES_API_URL, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': userAgent },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      })
      if (!response.ok) throw new UpdateError(`GitHub returned HTTP ${response.status} for the release list.`)
      return releasesResponseSchema.parse(await response.json())
    }
  }
}
