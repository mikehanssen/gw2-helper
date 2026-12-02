import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_APP_SETTINGS } from '@shared/updates.ts'
import { createFileAppSettingsRepository } from '@main/updates/app-settings-repository.ts'

describe('createFileAppSettingsRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'app-settings.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_find_missingFile_returnsDefaults', async () => {
    await expect(createFileAppSettingsRepository(filePath).find()).resolves.toEqual(DEFAULT_APP_SETTINGS)
  })

  it('test_update_persistsAcrossInstancesWithOwnerOnlyMode', async () => {
    await createFileAppSettingsRepository(filePath).update((current) => ({ ...current, includePrereleases: true }))

    await expect(createFileAppSettingsRepository(filePath).find()).resolves.toEqual({ includePrereleases: true })
    expect((await stat(filePath)).mode & 0o777).toBe(0o600)
  })

  it('test_find_fileWithoutNewerFields_fillsDefaults', async () => {
    await writeFile(filePath, JSON.stringify({ version: 1, settings: {} }))

    await expect(createFileAppSettingsRepository(filePath).find()).resolves.toEqual(DEFAULT_APP_SETTINGS)
  })
})
