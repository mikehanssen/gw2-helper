import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { mapIdSchema } from '@shared/map-completion-maps.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import type { CharactersService } from '@main/characters/characters-service.ts'
import type { MapCompletionRepository } from '@main/characters/map-completion-repository.ts'
import { assertAccountExists } from '@main/ipc/assert-account-exists.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema, accountReadInputSchema, characterNameInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

const characterInputSchema = accountReadInputSchema.extend({ characterName: characterNameInputSchema })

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
    const { accountId, force } = accountReadInputSchema.parse(input)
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
    await assertAccountExists(accountService, accountId)
    return mapCompletionRepository.setCompleted(accountId, change)
  })
}
