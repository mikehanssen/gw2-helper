import { z } from 'zod'
import { MAX_TRACKED_ACHIEVEMENTS, withTracking } from '@shared/achievements.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { AccountError } from '@main/accounts/account-service.ts'
import type { AchievementService } from '@main/achievements/achievement-service.ts'
import type { TrackedAchievementsRepository } from '@main/achievements/tracked-achievements-repository.ts'
import { handleAccountId, handleAccountRead, handleAccountWrite } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const achievementIdSchema = z.number().int().positive()
const catalogInputSchema = z.object({ force: z.boolean() })
const setTrackedInputSchema = z.object({
  accountId: accountIdInputSchema,
  achievementId: achievementIdSchema,
  isTracked: z.boolean()
})

interface AchievementHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  achievementService: AchievementService
  trackedRepository: TrackedAchievementsRepository
}

export function registerAchievementHandlers(
  { accountService, achievementService, trackedRepository }: Readonly<AchievementHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.achievementsCatalog, 'achievement catalog', (input) =>
    achievementService.getCatalog({ force: catalogInputSchema.parse(input).force })
  )

  handleAccountRead(handle, IPC_CHANNELS.achievementsProgress, 'achievement progress', (accountId, options) =>
    achievementService.getProgress(accountId, options)
  )

  handle(IPC_CHANNELS.achievementsObjectiveNames, 'achievement objective names', (input) =>
    achievementService.getObjectiveNames(achievementIdSchema.parse(input))
  )

  handleAccountId(handle, IPC_CHANNELS.achievementsTracked, 'tracked achievements', (accountId) =>
    trackedRepository.findByAccountId(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.achievementsSetTracked,
    'set achievement tracked',
    setTrackedInputSchema,
    async ({ accountId, achievementId, isTracked }) => {
      return trackedRepository.update(accountId, (tracked) => {
        const next = withTracking(tracked, achievementId, isTracked)
        if (next.trackedIds.length > MAX_TRACKED_ACHIEVEMENTS) {
          throw new AccountError(`You can track up to ${MAX_TRACKED_ACHIEVEMENTS} achievements.`)
        }
        return next
      })
    }
  )
}
