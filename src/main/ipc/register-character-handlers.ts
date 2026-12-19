import { z } from 'zod'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import { mapIdSchema } from '@shared/map-completion-maps.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import type { CharactersService } from '@main/characters/characters-service.ts'
import type { MapCompletionRepository } from '@main/characters/map-completion-repository.ts'
import { handleAccountId, handleAccountRead, handleAccountWrite } from '@main/ipc/account-handlers.ts'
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

  handleAccountRead(handle, IPC_CHANNELS.charactersOverview, 'character overview', (accountId, options) =>
    charactersService.getOverview(accountId, options)
  )

  handle(IPC_CHANNELS.charactersDetail, 'character detail', (input) => {
    const { accountId, characterName, force } = characterInputSchema.parse(input)
    return charactersService.getDetail(accountId, characterName, { force })
  })

  handle(IPC_CHANNELS.charactersStoryJournal, 'character story journal', (input) => {
    const { accountId, characterName, force } = characterInputSchema.parse(input)
    return charactersService.getStoryJournal(accountId, characterName, { force })
  })

  handleAccountId(handle, IPC_CHANNELS.charactersMapCompletion, 'map completion', (accountId) =>
    mapCompletionRepository.findByAccountId(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.charactersSetMapCompleted,
    'set map completed',
    setMapCompletedInputSchema,
    async ({ accountId, ...change }) =>
      mapCompletionRepository.setCompleted(accountId, change)
  )
}
