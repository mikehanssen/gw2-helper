import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_DASHBOARD_PREFERENCES } from '@shared/dashboard.ts'
import { createFileDashboardPreferencesRepository } from '@main/dashboard/dashboard-preferences-repository.ts'

describe('createFileDashboardPreferencesRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'dashboard-preferences.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_findByAccountId_unknownAccount_returnsDefaults', async () => {
    await expect(createFileDashboardPreferencesRepository(filePath).findByAccountId('a')).resolves.toEqual(
      DEFAULT_DASHBOARD_PREFERENCES
    )
  })

  it('test_update_persistsAcrossInstancesWithOwnerOnlyMode', async () => {
    await createFileDashboardPreferencesRepository(filePath).update('a', () => ({ hiddenWidgets: ['wv-special'] }))

    await expect(createFileDashboardPreferencesRepository(filePath).findByAccountId('a')).resolves.toEqual({
      hiddenWidgets: ['wv-special']
    })
    expect((await stat(filePath)).mode & 0o777).toBe(0o600)
  })

  it('test_update_isolatesAccounts', async () => {
    const repository = createFileDashboardPreferencesRepository(filePath)

    await repository.update('a', () => ({ hiddenWidgets: ['wv-daily'] }))

    await expect(repository.findByAccountId('b')).resolves.toEqual(DEFAULT_DASHBOARD_PREFERENCES)
  })

  it('test_update_unknownWidget_throwsAndKeepsStore', async () => {
    const repository = createFileDashboardPreferencesRepository(filePath)

    await expect(repository.update('a', () => ({ hiddenWidgets: ['nope' as 'wv-daily'] }))).rejects.toThrow()
    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_DASHBOARD_PREFERENCES)
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileDashboardPreferencesRepository(filePath)
    await repository.update('a', () => ({ hiddenWidgets: ['wv-daily'] }))
    await repository.update('b', () => ({ hiddenWidgets: ['daily-fractals'] }))

    await repository.delete('a')

    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_DASHBOARD_PREFERENCES)
    await expect(repository.findByAccountId('b')).resolves.toEqual({ hiddenWidgets: ['daily-fractals'] })
  })

  it('test_findByAccountId_removedWidgetIds_areDropped', async () => {
    await writeFile(
      filePath,
      JSON.stringify({ version: 1, accounts: { a: { hiddenWidgets: ['removed-widget', 'wv-daily'] } } })
    )

    await expect(createFileDashboardPreferencesRepository(filePath).findByAccountId('a')).resolves.toEqual({
      hiddenWidgets: ['wv-daily']
    })
    expect((await readdir(directory)).some((name) => name.includes('.corrupt-'))).toBe(false)
  })

  it('test_findByAccountId_corruptFile_quarantinesAndReturnsDefaults', async () => {
    await writeFile(filePath, '{ not json')

    await expect(createFileDashboardPreferencesRepository(filePath).findByAccountId('a')).resolves.toEqual(
      DEFAULT_DASHBOARD_PREFERENCES
    )
    expect((await readdir(directory)).some((name) => name.startsWith('dashboard-preferences.json.corrupt-'))).toBe(true)
  })
})
