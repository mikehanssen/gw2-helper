import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFileChecklistRepository } from '@main/dashboard/checklist-repository.ts'

const WEDNESDAY = new Date('2026-12-09T12:00:00.000Z')
const THURSDAY = new Date('2026-12-10T12:00:00.000Z')
const NEXT_WEEK = new Date('2026-12-16T12:00:00.000Z')

describe('createFileChecklistRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'dashboard-checklists.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_findByAccountId_unknownAccount_returnsEmptyPeriod', async () => {
    const repository = createFileChecklistRepository(filePath, () => WEDNESDAY)

    await expect(repository.findByAccountId('a', 'provisioner-tokens')).resolves.toEqual({
      periodStart: '2026-12-07T07:30:00.000Z',
      done: []
    })
  })

  it('test_setDone_persistsPerAccountAndChecklistAcrossInstances', async () => {
    const repository = createFileChecklistRepository(filePath, () => WEDNESDAY)
    await repository.setDone('a', { checklistId: 'provisioner-tokens', item: 'Pact', isDone: true })
    await repository.setDone('a', { checklistId: 'pact-agents', item: 'The Fox', isDone: true })
    await repository.setDone('b', { checklistId: 'provisioner-tokens', item: 'Ogre', isDone: true })

    const reopened = createFileChecklistRepository(filePath, () => WEDNESDAY)
    await expect(reopened.findByAccountId('a', 'provisioner-tokens')).resolves.toMatchObject({ done: ['Pact'] })
    await expect(reopened.findByAccountId('a', 'pact-agents')).resolves.toMatchObject({ done: ['The Fox'] })
    await expect(reopened.findByAccountId('b', 'provisioner-tokens')).resolves.toMatchObject({ done: ['Ogre'] })
  })

  it('test_findByAccountId_nextDay_clearsDailyButKeepsWeekly', async () => {
    const repository = createFileChecklistRepository(filePath, () => WEDNESDAY)
    await repository.setDone('a', { checklistId: 'provisioner-tokens', item: 'Pact', isDone: true })
    await repository.setDone('a', { checklistId: 'pact-agents', item: 'The Fox', isDone: true })

    const tomorrow = createFileChecklistRepository(filePath, () => THURSDAY)
    await expect(tomorrow.findByAccountId('a', 'pact-agents')).resolves.toMatchObject({ done: [] })
    await expect(tomorrow.findByAccountId('a', 'provisioner-tokens')).resolves.toMatchObject({ done: ['Pact'] })
  })

  it('test_setDone_afterWeeklyReset_startsFromEmptyPeriod', async () => {
    await createFileChecklistRepository(filePath, () => WEDNESDAY).setDone('a', {
      checklistId: 'provisioner-tokens',
      item: 'Pact',
      isDone: true
    })

    const next = await createFileChecklistRepository(filePath, () => NEXT_WEEK).setDone('a', {
      checklistId: 'provisioner-tokens',
      item: 'Ogre',
      isDone: true
    })

    expect(next).toEqual({ periodStart: '2026-12-14T07:30:00.000Z', done: ['Ogre'] })
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileChecklistRepository(filePath, () => WEDNESDAY)
    await repository.setDone('a', { checklistId: 'pact-agents', item: 'The Fox', isDone: true })
    await repository.setDone('b', { checklistId: 'pact-agents', item: 'Lady Derwena', isDone: true })

    await repository.delete('a')
    await repository.delete('missing')

    await expect(repository.findByAccountId('a', 'pact-agents')).resolves.toMatchObject({ done: [] })
    await expect(repository.findByAccountId('b', 'pact-agents')).resolves.toMatchObject({ done: ['Lady Derwena'] })
  })
})
