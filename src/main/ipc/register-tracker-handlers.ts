import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { MANUAL_STEP_IDS } from '@shared/legendary/goals.ts'
import {
  armorSetIdSchema,
  etaSettingsSchema,
  goalIdSchema,
  trackedSlotsSchema,
  weightSchema
} from '@shared/legendary/tracker-types.ts'
import type { TrackerState } from '@shared/legendary/tracker-types.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { handleAccountId, handleAccountRead, handleAccountWrite } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { PriceService } from '@main/legendary/price-service.ts'
import type { ProgressHistoryRepository } from '@main/legendary/progress-history-repository.ts'
import type { ProgressService } from '@main/legendary/progress-service.ts'
import type { TrackerStateRepository } from '@main/legendary/tracker-state-repository.ts'

const setManualInputSchema = z.object({
  accountId: accountIdInputSchema,
  stepId: z.string().refine((stepId) => MANUAL_STEP_IDS.has(stepId), 'Unknown manual step.'),
  isDone: z.boolean()
})
const setWeightInputSchema = z.object({ accountId: accountIdInputSchema, setId: armorSetIdSchema, weight: weightSchema })
const setSlotsInputSchema = z.object({ accountId: accountIdInputSchema, setId: armorSetIdSchema, slots: trackedSlotsSchema })
const setPriorityInputSchema = z.object({ accountId: accountIdInputSchema, goalId: goalIdSchema })
const setEtaSettingsInputSchema = z.object({ accountId: accountIdInputSchema, settings: etaSettingsSchema })

interface TrackerHandlerDeps {
  accountService: AccountService
  progressService: ProgressService
  trackerStateRepository: TrackerStateRepository
  historyRepository: ProgressHistoryRepository
  priceService: PriceService
}

function toggleManual(state: TrackerState, stepId: string, isDone: boolean): TrackerState {
  const others = state.manual.filter((id) => id !== stepId)
  return { ...state, manual: isDone ? [...others, stepId] : others }
}

export function registerTrackerHandlers(
  { accountService, progressService, trackerStateRepository, historyRepository, priceService }: Readonly<TrackerHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handleAccountRead(handle, IPC_CHANNELS.trackerSnapshot, 'tracker snapshot', (accountId, options) =>
    progressService.getSnapshot(accountId, options)
  )

  handleAccountId(handle, IPC_CHANNELS.trackerState, 'tracker state', (accountId) =>
    trackerStateRepository.findByAccountId(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.trackerSetManual,
    'tracker set manual',
    setManualInputSchema,
    async ({ accountId, stepId, isDone }) =>
      trackerStateRepository.update(accountId, (state) => toggleManual(state, stepId, isDone))
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.trackerSetWeight,
    'tracker set weight',
    setWeightInputSchema,
    async ({ accountId, setId, weight }) => {
      return trackerStateRepository.update(accountId, (state) => ({
        ...state,
        weights: { ...state.weights, [setId]: weight }
      }))
    }
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.trackerSetSlots,
    'tracker set slots',
    setSlotsInputSchema,
    async ({ accountId, setId, slots }) => {
      return trackerStateRepository.update(accountId, (state) => ({
        ...state,
        slots: { ...state.slots, [setId]: slots }
      }))
    }
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.trackerSetPriority,
    'tracker set priority',
    setPriorityInputSchema,
    async ({ accountId, goalId }) =>
      trackerStateRepository.update(accountId, (state) => ({ ...state, priority: goalId }))
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.trackerSetEtaSettings,
    'tracker set eta settings',
    setEtaSettingsInputSchema,
    async ({ accountId, settings }) =>
      trackerStateRepository.update(accountId, (state) => ({ ...state, eta: settings }))
  )

  handleAccountId(handle, IPC_CHANNELS.trackerHistory, 'tracker history', (accountId) =>
    historyRepository.findByAccountId(accountId)
  )

  handle(IPC_CHANNELS.trackerPrices, 'tracker prices', () => priceService.getPrices())
}
