import { describe, expect, it, vi } from 'vitest'
import { UpdateError } from '@main/updates/github-release-checker.ts'
import type { GithubReleaseChecker } from '@main/updates/github-release-checker.ts'
import { createGithubNotifyStrategy, toAssetSuffix } from '@main/updates/github-notify-strategy.ts'
import type { GithubRelease } from '@main/updates/release-selection.ts'

const BASE = 'https://github.com/mikehanssen/gw2-helper/releases'

const RELEASE: GithubRelease = {
  tag_name: 'v1.1.0',
  html_url: `${BASE}/tag/v1.1.0`,
  draft: false,
  prerelease: false,
  assets: [{ name: 'GW-Helper-1.1.0-mac-arm64.dmg', browser_download_url: `${BASE}/download/v1.1.0/a.dmg` }]
}

function setup(releases: GithubRelease[], assetSuffix: string | null = '-mac-arm64.dmg') {
  const checker: GithubReleaseChecker = { listReleases: vi.fn(async () => releases) }
  const openExternal = vi.fn(async () => undefined)
  const strategy = createGithubNotifyStrategy({ checker, currentVersion: '1.0.0', assetSuffix, openExternal })
  return { strategy, openExternal }
}

describe('createGithubNotifyStrategy', () => {
  it('test_check_newerRelease_returnsAvailable', async () => {
    const { strategy } = setup([RELEASE])

    await expect(strategy.check(false)).resolves.toEqual({
      status: 'available',
      version: '1.1.0',
      releaseUrl: `${BASE}/tag/v1.1.0`,
      downloadUrl: `${BASE}/download/v1.1.0/a.dmg`
    })
    expect(strategy.canAutoInstall).toBe(false)
  })

  it('test_check_noNewerRelease_returnsUpToDate', async () => {
    const { strategy } = setup([{ ...RELEASE, tag_name: 'v1.0.0' }])

    await expect(strategy.check(false)).resolves.toEqual({ status: 'up-to-date' })
  })

  it('test_download_afterCheck_opensInstaller', async () => {
    const { strategy, openExternal } = setup([RELEASE])
    await strategy.check(false)

    await strategy.download()

    expect(openExternal).toHaveBeenCalledWith(`${BASE}/download/v1.1.0/a.dmg`)
  })

  it('test_download_withoutInstaller_opensReleasePage', async () => {
    const { strategy, openExternal } = setup([RELEASE], null)
    await strategy.check(false)

    await strategy.download()

    expect(openExternal).toHaveBeenCalledWith(`${BASE}/tag/v1.1.0`)
  })

  it('test_download_beforeCheck_throws', async () => {
    const { strategy, openExternal } = setup([RELEASE])

    await expect(strategy.download()).rejects.toBeInstanceOf(UpdateError)
    expect(openExternal).not.toHaveBeenCalled()
  })

  it('test_install_throws', () => {
    expect(() => setup([]).strategy.install()).toThrow(UpdateError)
  })
})

describe('toAssetSuffix', () => {
  it('test_toAssetSuffix_matchesArtifactNames', () => {
    expect(toAssetSuffix('darwin', 'arm64')).toBe('-mac-arm64.dmg')
    expect(toAssetSuffix('darwin', 'x64')).toBe('-mac-x64.dmg')
    expect(toAssetSuffix('linux', 'x64')).toBeNull()
  })
})
