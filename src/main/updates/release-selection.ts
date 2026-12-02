import semver from 'semver'
import { z } from 'zod'
import { RELEASES_URL_PREFIX } from '@shared/updates.ts'

export const githubReleaseSchema = z.object({
  tag_name: z.string(),
  html_url: z.string(),
  draft: z.boolean(),
  prerelease: z.boolean(),
  assets: z.array(z.object({ name: z.string(), browser_download_url: z.string() })).default([])
})

export type GithubRelease = z.infer<typeof githubReleaseSchema>

export interface AvailableRelease {
  version: string
  releaseUrl: string
  downloadUrl: string | null
}

interface SelectionOptions {
  currentVersion: string
  includePrereleases: boolean
  /** End of this OS/arch's installer name, e.g. `-mac-arm64.dmg` (see `artifactName` in electron-builder.yml). */
  assetSuffix: string | null
}

/** Release and asset URLs come from the network; only ones inside this repository's releases are trusted. */
export function isReleaseUrl(url: string): boolean {
  return url.startsWith(RELEASES_URL_PREFIX)
}

function toVersion(tagName: string): string | null {
  return semver.valid(tagName.replace(/^v/, ''))
}

function findAssetUrl(release: GithubRelease, version: string, assetSuffix: string | null): string | null {
  if (assetSuffix === null) return null
  const name = `GW-Helper-${version}${assetSuffix}`
  const asset = release.assets.find((candidate) => candidate.name === name)
  return asset && isReleaseUrl(asset.browser_download_url) ? asset.browser_download_url : null
}

/** The newest published release above `currentVersion`, or null when the app is up to date. */
export function selectLatestRelease(
  releases: readonly GithubRelease[],
  { currentVersion, includePrereleases, assetSuffix }: Readonly<SelectionOptions>
): AvailableRelease | null {
  let best: AvailableRelease | null = null
  for (const release of releases) {
    const version = toVersion(release.tag_name)
    if (version === null || release.draft || !isReleaseUrl(release.html_url)) continue
    const isPrerelease = release.prerelease || semver.prerelease(version) !== null
    if (isPrerelease && !includePrereleases) continue
    if (!semver.gt(version, currentVersion)) continue
    if (best !== null && !semver.gt(version, best.version)) continue
    best = { version, releaseUrl: release.html_url, downloadUrl: findAssetUrl(release, version, assetSuffix) }
  }
  return best
}
