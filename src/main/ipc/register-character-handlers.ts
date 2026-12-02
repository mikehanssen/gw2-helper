import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { mapIdSchema } from '@shared/map-completion-maps.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import { AccountError } from '@main/accounts/account-service.ts'
import type { CharactersService } from '@main/characters/characters-service.ts'
import type { MapCompletionRepository } from '@main/characters/map-completion-repository.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema, characterNameInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const overviewInputSchema = z.object({ accountId: accountIdInputSchema, force: z.boolean() })

const characterInputSchema = z.object({
  accountId: accountIdInputSchema,
  characterName: characterNameInputSchema,
  force: z.boolean()
})

const setMapCompletedInputSchema = z.object({
  accountId: accountIdInputSchema,
  characterName: characterNameInputSchema,
  mapId: mapIdSchema,
  isCompleted: z.boolean()
})

interface CharacterHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  charactersService: CharactersService
  mapCompletionRepository: MapCompletionRepository
}

export function registerCharacterHandlers(
  { accountService, charactersService, mapCompletionRepository }: Readonly<CharacterHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.charactersOverview, 'character overview', (input) => {
    const { accountId, force } = overviewInputSchema.parse(input)
    return charactersService.getOverview(accountId, { force })
  })

  handle(IPC_CHANNELS.charactersDetail, 'character detail', (input) => {
    const { accountId, characterName, force } = characterInputSchema.parse(input)
    return charactersService.getDetail(accountId, characterName, { force })
  })

  handle(IPC_CHANNELS.charactersStoryJournal, 'character story journal', (input) => {
    const { accountId, characterName, force } = characterInputSchema.parse(input)
    return charactersService.getStoryJournal(accountId, characterName, { force })
  })

  handle(IPC_CHANNELS.charactersMapCompletion, 'map completion', (input) =>
    mapCompletionRepository.findByAccountId(accountIdInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.charactersSetMapCompleted, 'set map completed', async (input) => {
    const { accountId, ...change } = setMapCompletedInputSchema.parse(input)
    // Rejects IDs of removed accounts so the file never gains orphaned entries.
    const accounts = await accountService.list()
    if (!accounts.some((account) => account.id === accountId)) throw new AccountError('Account not found.')
    return mapCompletionRepository.setCompleted(accountId, change)
  })
}
