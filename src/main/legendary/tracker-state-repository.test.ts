import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_TRACKER_STATE } from '@shared/legendary/tracker-types.ts'
import { createFileTrackerStateRepository } from '@main/legendary/tracker-state-repository.ts'

describe('createFileTrackerStateRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'legendary-tracker.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_findByAccountId_unknownAccount_returnsDefaults', async () => {
    await expect(createFileTrackerStateRepository(filePath).findByAccountId('a')).resolves.toEqual(
      DEFAULT_TRACKER_STATE
    )
  })

  it('test_update_persistsAcrossInstancesWithOwnerOnlyMode', async () => {
    await createFileTrackerStateRepository(filePath).update('a', (state) => ({ ...state, manual: ['step'] }))

    await expect(createFileTrackerStateRepository(filePath).findByAccountId('a')).resolves.toMatchObject({
      manual: ['step']
    })
    expect((await stat(filePath)).mode & 0o777).toBe(0o600)
  })

  it('test_update_isolatesAccounts', async () => {
    const repository = createFileTrackerStateRepository(filePath)

    await repository.update('a', (state) => ({ ...state, weights: { ...state.weights, obsidian: 'light' } }))

    await expect(repository.findByAccountId('b')).resolves.toEqual(DEFAULT_TRACKER_STATE)
  })

  it('test_update_concurrentWrites_keepsBoth', async () => {
    const repository = createFileTrackerStateRepository(filePath)

    await Promise.all([
      repository.update('a', (state) => ({ ...state, manual: [...state.manual, 'one'] })),
      repository.update('a', (state) => ({ ...state, manual: [...state.manual, 'two'] }))
    ])

    await expect(createFileTrackerStateRepository(filePath).findByAccountId('a')).resolves.toMatchObject({
      manual: ['one', 'two']
    })
  })

  it('test_update_invalidState_throwsAndKeepsStore', async () => {
    const repository = createFileTrackerStateRepository(filePath)

    await expect(
      repository.update('a', (state) => ({ ...state, weights: { ...state.weights, obsidian: 'huge' as 'light' } }))
    ).rejects.toThrow()
    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_TRACKER_STATE)
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileTrackerStateRepository(filePath)
    await repository.update('a', (state) => ({ ...state, manual: ['x'] }))
    await repository.update('b', (state) => ({ ...state, manual: ['y'] }))

    await repository.delete('a')
    await repository.delete('missing')

    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_TRACKER_STATE)
    await expect(repository.findByAccountId('b')).resolves.toMatchObject({ manual: ['y'] })
  })

  it('test_findByAccountId_corruptFile_quarantinesAndReturnsDefaults', async () => {
    await writeFile(filePath, '{ not json')

    await expect(createFileTrackerStateRepository(filePath).findByAccountId('a')).resolves.toEqual(
      DEFAULT_TRACKER_STATE
    )
    expect((await readdir(directory)).some((name) => name.startsWith('legendary-tracker.json.corrupt-'))).toBe(true)
  })

  it('test_findByAccountId_fileFromBeforeEtaSettings_getsDefaults', async () => {
    const legacy = { version: 1, accounts: { a: { weights: { obsidian: 'light', 'perfected-envoy': 'heavy' }, manual: ['x'] } } }
    await writeFile(filePath, JSON.stringify(legacy))

    await expect(createFileTrackerStateRepository(filePath).findByAccountId('a')).resolves.toEqual({
      ...DEFAULT_TRACKER_STATE,
      weights: { obsidian: 'light', 'perfected-envoy': 'heavy' },
      manual: ['x']
    })
  })
})

