import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { IpcMainInvokeEvent } from 'electron'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import { createFileAccountRepository } from '@main/accounts/account-repository.ts'
import { createAccountService } from '@main/accounts/account-service.ts'
import { registerTrackerHandlers } from '@main/ipc/register-tracker-handlers.ts'
import { createPriceService } from '@main/legendary/price-service.ts'
import { createFileProgressHistoryRepository } from '@main/legendary/progress-history-repository.ts'
import { createProgressService } from '@main/legendary/progress-service.ts'
import { createFileTrackerStateRepository } from '@main/legendary/tracker-state-repository.ts'
import { VALID_API_KEY, buildGw2Client, fakeCipher } from '@main/test-fixtures.ts'

type Handler = (event: IpcMainInvokeEvent, input: unknown) => Promise<IpcResult<unknown>>

const handlers = vi.hoisted(() => new Map<string, Handler>())

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: Handler) => handlers.set(channel, handler) }
}))

const TRUSTED_EVENT = {} as IpcMainInvokeEvent
const MANUAL_STEP_ID = 'obsidian.access.soto'

describe('registerTrackerHandlers', () => {
  let directory: string
  let accountId: string
  let isTrusted: boolean

  beforeEach(async () => {
    handlers.clear()
    isTrusted = true
    directory = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
    const gw2Client = buildGw2Client({
      getPrices: async () => [{ id: 19721, buys: { unit_price: 1700 }, sells: { unit_price: 1800 } }]
    })
    const accountService = createAccountService({
      repository: createFileAccountRepository(join(directory, 'accounts.json')),
      gw2Client,
      cipher: fakeCipher
    })
    accountId = (await accountService.add(VALID_API_KEY)).id
    const historyRepository = createFileProgressHistoryRepository(join(directory, 'progress-history.json'))
    registerTrackerHandlers(
      {
        accountService,
        progressService: createProgressService({
          gw2Client,
          getApiKey: accountService.getApiKey,
          onSnapshot: historyRepository.record
        }),
        trackerStateRepository: createFileTrackerStateRepository(join(directory, 'legendary-tracker.json')),
        historyRepository,
        priceService: createPriceService({ gw2Client })
      },
      () => isTrusted
    )
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler for ${channel}`)
    return handler(TRUSTED_EVENT, input)
  }

  it('test_setManual_knownStep_persistsAndReturnsState', async () => {
    await invoke(IPC_CHANNELS.trackerSetManual, { accountId, stepId: MANUAL_STEP_ID, isDone: true })

    await expect(invoke(IPC_CHANNELS.trackerState, accountId)).resolves.toMatchObject({
      success: true,
      data: { manual: [MANUAL_STEP_ID] }
    })
  })

  it('test_setManual_undo_removesStep', async () => {
    await invoke(IPC_CHANNELS.trackerSetManual, { accountId, stepId: MANUAL_STEP_ID, isDone: true })

    await expect(
      invoke(IPC_CHANNELS.trackerSetManual, { accountId, stepId: MANUAL_STEP_ID, isDone: false })
    ).resolves.toMatchObject({ data: { manual: [] } })
  })

  it('test_setManual_apiTrackedStep_isRejected', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetManual, { accountId, stepId: 'obsidian.craft.pieces', isDone: true })
    ).resolves.toMatchObject({ success: false })
  })

  it('test_setManual_unknownAccount_isRejected', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetManual, { accountId: 'missing', stepId: MANUAL_STEP_ID, isDone: true })
    ).resolves.toMatchObject({ success: false, error: 'Account not found.' })
  })

  it('test_setWeight_validInput_updatesOnlyThatSet', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetWeight, { accountId, setId: 'obsidian', weight: 'light' })
    ).resolves.toMatchObject({ data: { weights: { obsidian: 'light', 'perfected-envoy': 'heavy' } } })
  })

  it('test_setSlots_validInput_updatesOnlyThatSet', async () => {
    const result = await invoke(IPC_CHANNELS.trackerSetSlots, { accountId, setId: 'obsidian', slots: ['helm', 'coat'] })

    expect(result).toMatchObject({ success: true, data: { slots: { obsidian: ['helm', 'coat'] } } })
    expect(result).toMatchObject({ data: { slots: { 'perfected-envoy': { length: 6 } } } })
  })

  it('test_setSlots_emptyOrUnknownSlots_isRejected', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetSlots, { accountId, setId: 'obsidian', slots: [] })
    ).resolves.toMatchObject({ success: false })
    await expect(
      invoke(IPC_CHANNELS.trackerSetSlots, { accountId, setId: 'obsidian', slots: ['cape'] })
    ).resolves.toMatchObject({ success: false })
    await expect(
      invoke(IPC_CHANNELS.trackerSetSlots, { accountId, setId: 'obsidian', slots: ['helm', 'helm'] })
    ).resolves.toMatchObject({ success: false })
  })

  it('test_setWeight_invalidWeight_isRejected', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetWeight, { accountId, setId: 'obsidian', weight: 'huge' })
    ).resolves.toMatchObject({ success: false })
  })

  it('test_snapshot_validInput_returnsSnapshotWithoutKey', async () => {
    const result = await invoke(IPC_CHANNELS.trackerSnapshot, { accountId, force: false })

    expect(result).toMatchObject({ success: true, data: { legendaries: [] } })
    expect(JSON.stringify(result)).not.toContain(VALID_API_KEY)
  })

  it('test_handlers_untrustedSender_areRejected', async () => {
    isTrusted = false

    await expect(invoke(IPC_CHANNELS.trackerState, accountId)).resolves.toMatchObject({ success: false })
  })

  it('test_setPriority_validSet_persists', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetPriority, { accountId, goalId: 'obsidian' })
    ).resolves.toMatchObject({ data: { priority: 'obsidian' } })
  })

  it('test_setPriority_trinketGoal_persists', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetPriority, { accountId, goalId: 'aurora' })
    ).resolves.toMatchObject({ data: { priority: 'aurora' } })
  })

  it('test_setPriority_unknownGoal_isRejected', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetPriority, { accountId, goalId: 'twilight' })
    ).resolves.toMatchObject({ success: false })
  })

  it('test_setWeight_trinketGoal_isRejected', async () => {
    await expect(
      invoke(IPC_CHANNELS.trackerSetWeight, { accountId, setId: 'aurora', weight: 'light' })
    ).resolves.toMatchObject({ success: false })
  })

  it('test_setEtaSettings_valid_persists', async () => {
    const settings = { playHoursPerWeek: 15, goldPerHourCopper: 300_000, rateOverrides: { 'static-charge': 200 } }

    await expect(invoke(IPC_CHANNELS.trackerSetEtaSettings, { accountId, settings })).resolves.toMatchObject({
      data: { eta: settings }
    })
  })

  it('test_setEtaSettings_unknownResourceOrNegative_isRejected', async () => {
    const base = { playHoursPerWeek: 15, goldPerHourCopper: 300_000 }

    await expect(
      invoke(IPC_CHANNELS.trackerSetEtaSettings, { accountId, settings: { ...base, rateOverrides: { nope: 1 } } })
    ).resolves.toMatchObject({ success: false })
    await expect(
      invoke(IPC_CHANNELS.trackerSetEtaSettings, {
        accountId,
        settings: { ...base, playHoursPerWeek: -1, rateOverrides: {} }
      })
    ).resolves.toMatchObject({ success: false })
  })

  it('test_history_afterSnapshot_containsTodaysEntry', async () => {
    await invoke(IPC_CHANNELS.trackerSnapshot, { accountId, force: false })

    const result = await invoke(IPC_CHANNELS.trackerHistory, accountId)

    expect(result).toMatchObject({ success: true })
    expect(result.data).toHaveLength(1)
  })

  it('test_prices_returnsSellPricesByItemId', async () => {
    await expect(invoke(IPC_CHANNELS.trackerPrices, undefined)).resolves.toMatchObject({
      success: true,
      data: { '19721': 1800 }
    })
  })
})

