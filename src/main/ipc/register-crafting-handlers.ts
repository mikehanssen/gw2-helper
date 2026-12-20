import { z } from 'zod'
import { craftingExportSectionSchema, shoppingCsv, usedOwnedCsv } from '@shared/crafting/export.ts'
import { calculatorStateSchema } from '@shared/crafting/types.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { AccountService } from '@main/accounts/account-service.ts'
import type { CalculatorStateRepository } from '@main/crafting/calculator-state-repository.ts'
import type { CraftableItemSearch } from '@main/crafting/craftable-item-search.ts'
import type { CraftingService } from '@main/crafting/crafting-service.ts'
import { handleAccountId, handleAccountRead, handleAccountWrite } from '@main/ipc/account-handlers.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema } from '@main/ipc/input-schemas.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'
import type { SaveTextFile } from '@main/wallet/session-transfer-service.ts'

const MAX_QUERY_LENGTH = 100

const searchQuerySchema = z.string().max(MAX_QUERY_LENGTH)
const setStateInputSchema = z.object({ accountId: accountIdInputSchema, state: calculatorStateSchema })
const exportInputSchema = z.object({ accountId: accountIdInputSchema, section: craftingExportSectionSchema })

interface CraftingHandlerDeps {
  accountService: Pick<AccountService, 'list'>
  stateRepository: CalculatorStateRepository
  craftingService: CraftingService
  searchItems: CraftableItemSearch
  saveTextFile: SaveTextFile
  now?: () => Date
}

export function registerCraftingHandlers(
  { accountService, stateRepository, craftingService, searchItems, saveTextFile, now = () => new Date() }: Readonly<CraftingHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.craftingSearchItems, 'search craftable items', (input) => searchItems(searchQuerySchema.parse(input)))

  handleAccountId(handle, IPC_CHANNELS.craftingGetState, 'crafting calculator state', (accountId) =>
    stateRepository.findByAccountId(accountId)
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.craftingSetState,
    'save crafting calculator',
    setStateInputSchema,
    ({ accountId, state }) => stateRepository.update(accountId, () => state)
  )

  handleAccountRead(handle, IPC_CHANNELS.craftingCalculate, 'crafting calculation', (accountId, { force }) =>
    craftingService.calculate(accountId, { force })
  )

  handleAccountWrite(
    handle,
    accountService,
    IPC_CHANNELS.craftingExportCsv,
    'export crafting list',
    exportInputSchema,
    async ({ accountId, section }) => {
      const [result, state] = await Promise.all([
        craftingService.calculate(accountId),
        stateRepository.findByAccountId(accountId)
      ])
      const content = section === 'shopping' ? shoppingCsv(result, state.shoppingOrder) : usedOwnedCsv(result)
      const date = now().toISOString().slice(0, 10)
      const defaultFileName = `gw-helper-${section === 'shopping' ? 'shopping-list' : 'used-materials'}-${date}.csv`
      return saveTextFile({ defaultFileName, format: 'csv', content })
    }
  )
}
