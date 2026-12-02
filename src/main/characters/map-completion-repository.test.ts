import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFileMapCompletionRepository } from '@main/characters/map-completion-repository.ts'

describe('createFileMapCompletionRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'map-completion.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_findByAccountId_unknownAccount_returnsEmpty', async () => {
    await expect(createFileMapCompletionRepository(filePath).findByAccountId('a')).resolves.toEqual({})
  })

  it('test_setCompleted_persistsPerCharacterAcrossInstances', async () => {
    const repository = createFileMapCompletionRepository(filePath)
    await repository.setCompleted('a', { characterName: 'Test One', mapId: 15, isCompleted: true })
    await repository.setCompleted('a', { characterName: 'Test Two', mapId: 18, isCompleted: true })

    await expect(createFileMapCompletionRepository(filePath).findByAccountId('a')).resolves.toEqual({
      'Test One': [15],
      'Test Two': [18]
    })
  })

  it('test_setCompleted_unticking_removesMap', async () => {
    const repository = createFileMapCompletionRepository(filePath)
    await repository.setCompleted('a', { characterName: 'Test One', mapId: 15, isCompleted: true })

    await expect(
      repository.setCompleted('a', { characterName: 'Test One', mapId: 15, isCompleted: false })
    ).resolves.toEqual({ 'Test One': [] })
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileMapCompletionRepository(filePath)
    await repository.setCompleted('a', { characterName: 'Test One', mapId: 15, isCompleted: true })
    await repository.setCompleted('b', { characterName: 'Test One', mapId: 18, isCompleted: true })

    await repository.delete('a')
    await repository.delete('missing')

    await expect(repository.findByAccountId('a')).resolves.toEqual({})
    await expect(repository.findByAccountId('b')).resolves.toEqual({ 'Test One': [18] })
  })
})
