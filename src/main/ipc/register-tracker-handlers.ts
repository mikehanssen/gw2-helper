import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { MANUAL_STEP_IDS } from '@shared/legendary/sets/index.ts'
import { etaSettingsSchema, setIdSchema, weightSchema } from '@shared/legendary/tracker-types.ts'
import type { TrackerState } from '@shared/legendary/tracker-types.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { AccountError } from '@main/accounts/account-service.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { PriceService } from '@main/legendary/price-service.ts'
import type { ProgressHistoryRepository } from '@main/legendary/progress-history-repository.ts'
import type { ProgressService } from '@main/legendary/progress-service.ts'
import type { TrackerStateRepository } from '@main/legendary/tracker-state-repository.ts'

const snapshotInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })
const setManualInputSchema = z.object({
  accountId: accountIdInputSchema,
  stepId: z.string().refine((stepId) => MANUAL_STEP_IDS.has(stepId), 'Unknown manual step.'),
  isDone: z.boolean()
})
const setWeightInputSchema = z.object({ accountId: accountIdInputSchema, setId: setIdSchema, weight: weightSchema })
const setPriorityInputSchema = z.object({ accountId: accountIdInputSchema, setId: setIdSchema })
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

  /** Rejects IDs of removed accounts so the state file never gains orphaned entries. */
  async function assertAccountExists(accountId: string): Promise<void> {
    const accounts = await accountService.list()
    if (!accounts.some((account) => account.id === accountId)) throw new AccountError('Account not found.')
  }

  handle(IPC_CHANNELS.trackerSnapshot, 'tracker snapshot', (input) => {
    const { accountId, force } = snapshotInputSchema.parse(input)
    return progressService.getSnapshot(accountId, { force })
  })

  handle(IPC_CHANNELS.trackerState, 'tracker state', (input) =>
    trackerStateRepository.findByAccountId(accountIdInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.trackerSetManual, 'tracker set manual', async (input) => {
    const { accountId, stepId, isDone } = setManualInputSchema.parse(input)
    await assertAccountExists(accountId)
    return trackerStateRepository.update(accountId, (state) => toggleManual(state, stepId, isDone))
  })

  handle(IPC_CHANNELS.trackerSetWeight, 'tracker set weight', async (input) => {
    const { accountId, setId, weight } = setWeightInputSchema.parse(input)
    await assertAccountExists(accountId)
    return trackerStateRepository.update(accountId, (state) => ({
      ...state,
      weights: { ...state.weights, [setId]: weight }
    }))
  })

  handle(IPC_CHANNELS.trackerSetPriority, 'tracker set priority', async (input) => {
    const { accountId, setId } = setPriorityInputSchema.parse(input)
    await assertAccountExists(accountId)
    return trackerStateRepository.update(accountId, (state) => ({ ...state, priority: setId }))
  })

  handle(IPC_CHANNELS.trackerSetEtaSettings, 'tracker set eta settings', async (input) => {
    const { accountId, settings } = setEtaSettingsInputSchema.parse(input)
    await assertAccountExists(accountId)
    return trackerStateRepository.update(accountId, (state) => ({ ...state, eta: settings }))
  })

  handle(IPC_CHANNELS.trackerHistory, 'tracker history', (input) =>
    historyRepository.findByAccountId(accountIdInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.trackerPrices, 'tracker prices', () => priceService.getPrices())
}
