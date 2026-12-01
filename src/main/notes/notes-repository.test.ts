import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_NOTES } from '@shared/notes.ts'
import { createFileNotesRepository } from '@main/notes/notes-repository.ts'

describe('createFileNotesRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'notes.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_findByAccountId_unknownAccount_returnsNoNotes', async () => {
    await expect(createFileNotesRepository(filePath).findByAccountId('a')).resolves.toEqual(DEFAULT_NOTES)
  })

  it('test_update_persistsAcrossInstancesWithOwnerOnlyMode', async () => {
    await createFileNotesRepository(filePath).update('a', () => ({ notes: { 'achievement:1': 'Do with guild' } }))

    await expect(createFileNotesRepository(filePath).findByAccountId('a')).resolves.toEqual({
      notes: { 'achievement:1': 'Do with guild' }
    })
    expect((await stat(filePath)).mode & 0o777).toBe(0o600)
  })

  it('test_update_invalidKey_throwsAndKeepsStore', async () => {
    const repository = createFileNotesRepository(filePath)

    await expect(repository.update('a', () => ({ notes: { 'bogus:1': 'x' } }))).rejects.toThrow()
    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_NOTES)
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileNotesRepository(filePath)
    await repository.update('a', () => ({ notes: { 'step:x': 'a' } }))
    await repository.update('b', () => ({ notes: { 'step:x': 'b' } }))

    await repository.delete('a')

    await expect(repository.findByAccountId('a')).resolves.toEqual(DEFAULT_NOTES)
    await expect(repository.findByAccountId('b')).resolves.toEqual({ notes: { 'step:x': 'b' } })
  })
})
