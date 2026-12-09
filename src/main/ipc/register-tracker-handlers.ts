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
import { assertAccountExists } from '@main/ipc/assert-account-exists.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema, accountReadInputSchema } from '@main/ipc/input-schemas.ts'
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

  handle(IPC_CHANNELS.trackerSnapshot, 'tracker snapshot', (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return progressService.getSnapshot(accountId, { force })
  })

  handle(IPC_CHANNELS.trackerState, 'tracker state', (input) =>
    trackerStateRepository.findByAccountId(accountIdInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.trackerSetManual, 'tracker set manual', async (input) => {
    const { accountId, stepId, isDone } = setManualInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return trackerStateRepository.update(accountId, (state) => toggleManual(state, stepId, isDone))
  })

  handle(IPC_CHANNELS.trackerSetWeight, 'tracker set weight', async (input) => {
    const { accountId, setId, weight } = setWeightInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return trackerStateRepository.update(accountId, (state) => ({
      ...state,
      weights: { ...state.weights, [setId]: weight }
    }))
  })

  handle(IPC_CHANNELS.trackerSetSlots, 'tracker set slots', async (input) => {
    const { accountId, setId, slots } = setSlotsInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return trackerStateRepository.update(accountId, (state) => ({
      ...state,
      slots: { ...state.slots, [setId]: slots }
    }))
  })

  handle(IPC_CHANNELS.trackerSetPriority, 'tracker set priority', async (input) => {
    const { accountId, goalId } = setPriorityInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return trackerStateRepository.update(accountId, (state) => ({ ...state, priority: goalId }))
  })

  handle(IPC_CHANNELS.trackerSetEtaSettings, 'tracker set eta settings', async (input) => {
    const { accountId, settings } = setEtaSettingsInputSchema.parse(input)
    await assertAccountExists(accountService, accountId)
    return trackerStateRepository.update(accountId, (state) => ({ ...state, eta: settings }))
  })

  handle(IPC_CHANNELS.trackerHistory, 'tracker history', (input) =>
    historyRepository.findByAccountId(accountIdInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.trackerPrices, 'tracker prices', () => priceService.getPrices())
}
