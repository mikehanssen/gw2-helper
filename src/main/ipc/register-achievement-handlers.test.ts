import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_TRACKED_ACHIEVEMENTS } from '@shared/achievements.ts'
import type { TrackedAchievements } from '@shared/achievements.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { AchievementService } from '@main/achievements/achievement-service.ts'
import type { TrackedAchievementsRepository } from '@main/achievements/tracked-achievements-repository.ts'
import { registerAchievementHandlers } from '@main/ipc/register-achievement-handlers.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const ACCOUNT_ID = buildGw2Account().id

describe('registerAchievementHandlers', () => {
  let stored: TrackedAchievements
  let repository: TrackedAchievementsRepository
  let achievementService: AchievementService

  beforeEach(() => {
    handlers.clear()
    stored = { trackedIds: [] }
    repository = {
      findByAccountId: vi.fn(async () => stored),
      update: vi.fn(async (_accountId, updater) => {
        stored = updater(stored)
        return stored
      }),
      delete: vi.fn(async () => undefined)
    }
    achievementService = {
      getCatalog: vi.fn(async () => ({ fetchedAt: '', groups: [], categories: [], achievements: [], isStale: false })),
      getProgress: vi.fn(async () => ({ fetchedAt: '', dailyAp: null, monthlyAp: null, entries: [] })),
      getObjectiveNames: vi.fn(async () => ({})),
      clear: vi.fn()
    }
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerAchievementHandlers
    >[0]['accountService']
    registerAchievementHandlers({ accountService, achievementService, trackedRepository: repository }, () => true)
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler registered for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_progress_validInput_passesForceToService', async () => {
    await expect(invoke(IPC_CHANNELS.achievementsProgress, { accountId: ACCOUNT_ID, force: true })).resolves.toMatchObject({
      success: true
    })
    expect(achievementService.getProgress).toHaveBeenCalledWith(ACCOUNT_ID, { force: true })
  })

  it('test_objectiveNames_invalidId_fails', async () => {
    await expect(invoke(IPC_CHANNELS.achievementsObjectiveNames, 'abc')).resolves.toMatchObject({ success: false })
    expect(achievementService.getObjectiveNames).not.toHaveBeenCalled()
  })

  it('test_setTracked_track_storesId', async () => {
    const result = await invoke(IPC_CHANNELS.achievementsSetTracked, { accountId: ACCOUNT_ID, achievementId: 42, isTracked: true })

    expect(result).toEqual({ success: true, data: { trackedIds: [42] }, error: null })
  })

  it('test_setTracked_overLimit_failsWithMessage', async () => {
    stored = { trackedIds: Array.from({ length: MAX_TRACKED_ACHIEVEMENTS }, (_, index) => index + 1) }

    const result = await invoke(IPC_CHANNELS.achievementsSetTracked, { accountId: ACCOUNT_ID, achievementId: 999, isTracked: true })

    expect(result).toEqual({
      success: false,
      data: null,
      error: `You can track up to ${MAX_TRACKED_ACHIEVEMENTS} achievements.`
    })
    expect(stored.trackedIds).toHaveLength(MAX_TRACKED_ACHIEVEMENTS)
  })

  it('test_setTracked_unknownAccount_failsWithoutSaving', async () => {
    const input = { accountId: 'removed-account', achievementId: 42, isTracked: true }

    await expect(invoke(IPC_CHANNELS.achievementsSetTracked, input)).resolves.toMatchObject({ success: false })
    expect(repository.update).not.toHaveBeenCalled()
  })
})
