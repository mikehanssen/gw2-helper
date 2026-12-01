import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_TRACKED_ACHIEVEMENTS } from '@shared/achievements.ts'
import { createFileTrackedAchievementsRepository } from '@main/achievements/tracked-achievements-repository.ts'

describe('createFileTrackedAchievementsRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'tracked-achievements.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_findByAccountId_unknownAccount_returnsEmpty', async () => {
    await expect(createFileTrackedAchievementsRepository(filePath).findByAccountId('a')).resolves.toEqual(
      DEFAULT_TRACKED_ACHIEVEMENTS
    )
  })

  it('test_update_persistsAcrossInstances', async () => {
    await createFileTrackedAchievementsRepository(filePath).update('a', () => ({ trackedIds: [5, 7] }))

    await expect(createFileTrackedAchievementsRepository(filePath).findByAccountId('a')).resolves.toEqual({
      trackedIds: [5, 7]
    })
  })

  it('test_update_invalidValue_throwsAndKeepsStore', async () => {
    const repository = createFileTrackedAchievementsRepository(filePath)

    await expect(repository.update('a', () => ({ trackedIds: [1.5] }))).rejects.toThrow()
    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_TRACKED_ACHIEVEMENTS)
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileTrackedAchievementsRepository(filePath)
    await repository.update('a', () => ({ trackedIds: [1] }))
    await repository.update('b', () => ({ trackedIds: [2] }))

    await repository.delete('a')

    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_TRACKED_ACHIEVEMENTS)
    await expect(repository.findByAccountId('b')).resolves.toEqual({ trackedIds: [2] })
  })
})
