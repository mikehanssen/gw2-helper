import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ProgressSnapshot } from '@shared/legendary/tracker-types.ts'
import { createFileProgressHistoryRepository } from '@main/legendary/progress-history-repository.ts'

function buildSnapshot(fetchedAt: string, insight = 0): ProgressSnapshot {
  return {
    fetchedAt,
    items: {},
    currencies: { '70': insight },
    achievements: {},
    masteries: {},
    recipes: [],
    legendaries: [],
    crafting: {},
    endpoints: {}
  }
}

describe('createFileProgressHistoryRepository', () => {
  let directory: string
  let filePath: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    filePath = join(directory, 'progress-history.json')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('test_record_sameDayTwice_keepsLatestOnly', async () => {
    const repository = createFileProgressHistoryRepository(filePath, 'key-1')

    await repository.record('a', buildSnapshot('2026-11-30T08:00:00.000Z', 10))
    await repository.record('a', buildSnapshot('2026-11-30T20:00:00.000Z', 20))

    await expect(createFileProgressHistoryRepository(filePath).findByAccountId('a')).resolves.toEqual([
      { date: '2026-11-30', items: {}, currencies: { '70': 20 }, trackingKey: 'key-1' }
    ])
  })

  it('test_record_moreThanSixtyDays_trimsOldest', async () => {
    const repository = createFileProgressHistoryRepository(filePath)
    const start = Date.parse('2026-09-01T12:00:00.000Z')

    for (let day = 0; day < 62; day += 1) {
      await repository.record('a', buildSnapshot(new Date(start + day * 86_400_000).toISOString()))
    }

    const entries = await repository.findByAccountId('a')
    expect(entries).toHaveLength(60)
    expect(entries[0]?.date).toBe('2026-09-03')
  })

  it('test_delete_removesOnlyThatAccount', async () => {
    const repository = createFileProgressHistoryRepository(filePath)
    await repository.record('a', buildSnapshot('2026-11-30T08:00:00.000Z'))
    await repository.record('b', buildSnapshot('2026-11-30T08:00:00.000Z'))

    await repository.delete('a')

    await expect(repository.findByAccountId('a')).resolves.toEqual([])
    await expect(repository.findByAccountId('b')).resolves.toHaveLength(1)
  })
})
