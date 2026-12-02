import { describe, expect, it } from 'vitest'
import { isReleaseUrl, selectLatestRelease } from '@main/updates/release-selection.ts'
import type { GithubRelease } from '@main/updates/release-selection.ts'

const BASE = 'https://github.com/mikehanssen/gw2-helper/releases'
const MAC_ARM = '-mac-arm64.dmg'

function release(tag: string, overrides: Partial<GithubRelease> = {}): GithubRelease {
  const version = tag.replace(/^v/, '')
  return {
    tag_name: tag,
    html_url: `${BASE}/tag/${tag}`,
    draft: false,
    prerelease: version.includes('-'),
    assets: [
      { name: `GW-Helper-${version}-mac-arm64.dmg`, browser_download_url: `${BASE}/download/${tag}/a.dmg` },
      { name: `GW-Helper-${version}-mac-x64.dmg`, browser_download_url: `${BASE}/download/${tag}/b.dmg` }
    ],
    ...overrides
  }
}

const stable = { currentVersion: '0.2.0', includePrereleases: false, assetSuffix: MAC_ARM }

describe('selectLatestRelease', () => {
  it('test_select_newerStable_returnsItWithArchInstaller', () => {
    expect(selectLatestRelease([release('v0.3.0'), release('v0.2.0')], stable)).toEqual({
      version: '0.3.0',
      releaseUrl: `${BASE}/tag/v0.3.0`,
      downloadUrl: `${BASE}/download/v0.3.0/a.dmg`
    })
  })

  it('test_select_x64_picksX64Asset', () => {
    const result = selectLatestRelease([release('v0.3.0')], { ...stable, assetSuffix: '-mac-x64.dmg' })

    expect(result?.downloadUrl).toBe(`${BASE}/download/v0.3.0/b.dmg`)
  })

  it('test_select_sameOrOlderVersion_returnsNull', () => {
    expect(selectLatestRelease([release('v0.2.0'), release('v0.1.0')], stable)).toBeNull()
  })

  it('test_select_unsortedReleases_returnsHighestVersion', () => {
    const result = selectLatestRelease([release('v0.3.0'), release('v0.10.0'), release('v0.4.0')], stable)

    expect(result?.version).toBe('0.10.0')
  })

  it('test_select_prereleaseWithToggleOff_isSkipped', () => {
    expect(selectLatestRelease([release('v0.3.0-beta.1')], stable)).toBeNull()
  })

  it('test_select_prereleaseFlagWithoutSuffix_isSkippedWhenToggleOff', () => {
    expect(selectLatestRelease([release('v0.3.0', { prerelease: true })], stable)).toBeNull()
  })

  it('test_select_prereleaseWithToggleOn_isOffered', () => {
    const result = selectLatestRelease([release('v0.3.0-beta.1'), release('v0.2.1')], {
      ...stable,
      includePrereleases: true
    })

    expect(result?.version).toBe('0.3.0-beta.1')
  })

  it('test_select_draftOrInvalidTag_isSkipped', () => {
    expect(selectLatestRelease([release('v0.3.0', { draft: true }), release('nightly')], stable)).toBeNull()
  })

  it('test_select_foreignReleaseUrl_isSkipped', () => {
    expect(
      selectLatestRelease([release('v0.3.0', { html_url: 'https://evil.example/releases/v0.3.0' })], stable)
    ).toBeNull()
  })

  it('test_select_foreignAssetUrl_fallsBackToReleasePage', () => {
    const assets = [{ name: 'GW-Helper-0.3.0-mac-arm64.dmg', browser_download_url: 'https://evil.example/a.dmg' }]

    expect(selectLatestRelease([release('v0.3.0', { assets })], stable)?.downloadUrl).toBeNull()
  })

  it('test_select_noAssetSuffix_hasNoDownloadUrl', () => {
    expect(selectLatestRelease([release('v0.3.0')], { ...stable, assetSuffix: null })?.downloadUrl).toBeNull()
  })
})

describe('isReleaseUrl', () => {
  it('test_isReleaseUrl_onlyAcceptsThisRepository', () => {
    expect(isReleaseUrl(`${BASE}/tag/v1.0.0`)).toBe(true)
    expect(isReleaseUrl('https://github.com/mikehanssen/other/releases/tag/v1.0.0')).toBe(false)
    expect(isReleaseUrl('https://github.com/mikehanssen/gw2-helper.evil.example/releases/')).toBe(false)
  })
})
