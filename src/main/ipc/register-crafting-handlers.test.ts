import type { IpcMainInvokeEvent } from 'electron'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { DEFAULT_CALCULATOR_STATE, withTarget } from '@shared/crafting/calculator-state.ts'
import type { CraftingResult } from '@shared/crafting/types.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { IpcResult } from '@shared/ipc.ts'
import type { CalculatorStateRepository } from '@main/crafting/calculator-state-repository.ts'
import type { CraftableItemSearch } from '@main/crafting/craftable-item-search.ts'
import type { CraftingService } from '@main/crafting/crafting-service.ts'
import { registerCraftingHandlers } from '@main/ipc/register-crafting-handlers.ts'
import { buildGw2Account } from '@main/test-fixtures.ts'
import { ipcHandlers as handlers } from '@main/test-ipc.ts'
import type { SaveTextFile } from '@main/wallet/session-transfer-service.ts'

vi.mock('electron', async () => (await import('@main/test-ipc.ts')).electronMock)

const ACCOUNT_ID = buildGw2Account().id
const NOW = new Date('2026-12-20T12:00:00Z')

const RESULT: CraftingResult = {
  calculatedAt: NOW.toISOString(),
  trees: [],
  totalCost: 0,
  currencyCost: {},
  currencyOpportunityCost: 0,
  currencyRequirements: [],
  subtractedTargets: {},
  usedOwned: [],
  shopping: [{ itemId: 5, count: 3, priceEach: 100, total: 300 }],
  steps: [],
  requiredDisciplines: [],
  requiredRecipes: [],
  randomOutputItemIds: [],
  items: { 5: { itemId: 5, name: '=Mystic Coin', icon: null, rarity: 'Rare' } },
  currencies: {},
  owned: {}
}

describe('registerCraftingHandlers', () => {
  let repository: CalculatorStateRepository
  let craftingService: CraftingService
  let searchItems: Mock<CraftableItemSearch>
  let saveTextFile: Mock<SaveTextFile>

  beforeEach(() => {
    handlers.clear()
    repository = {
      findByAccountId: vi.fn(async () => DEFAULT_CALCULATOR_STATE),
      update: vi.fn(async (_id, updater) => updater(DEFAULT_CALCULATOR_STATE)),
      delete: vi.fn()
    }
    craftingService = { calculate: vi.fn(async () => RESULT) }
    searchItems = vi.fn<CraftableItemSearch>(async () => [])
    saveTextFile = vi.fn<SaveTextFile>(async () => '/downloads/list.csv')
    const accountService = { list: vi.fn(async () => [{ id: ACCOUNT_ID }]) } as unknown as Parameters<
      typeof registerCraftingHandlers
    >[0]['accountService']
    registerCraftingHandlers(
      { accountService, stateRepository: repository, craftingService, searchItems, saveTextFile, now: () => NOW },
      () => true
    )
  })

  function invoke(channel: string, input: unknown): Promise<IpcResult<unknown>> {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`No handler registered for ${channel}`)
    return handler({} as IpcMainInvokeEvent, input)
  }

  it('test_searchItems_tooLongQuery_failsWithoutSearching', async () => {
    await expect(invoke(IPC_CHANNELS.craftingSearchItems, 'x'.repeat(101))).resolves.toMatchObject({ success: false })
    expect(searchItems).not.toHaveBeenCalled()
  })

  it('test_setState_validState_isSaved', async () => {
    const state = withTarget(DEFAULT_CALCULATOR_STATE, 91536)

    await expect(invoke(IPC_CHANNELS.craftingSetState, { accountId: ACCOUNT_ID, state })).resolves.toMatchObject({
      success: true,
      data: state
    })
  })

  it('test_setState_unknownAccount_failsWithoutSaving', async () => {
    const result = await invoke(IPC_CHANNELS.craftingSetState, { accountId: 'removed', state: DEFAULT_CALCULATOR_STATE })

    expect(result).toMatchObject({ success: false })
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('test_setState_invalidState_failsWithoutSaving', async () => {
    const state = { ...DEFAULT_CALCULATOR_STATE, targets: [{ itemId: 1, amount: -5 }] }

    await expect(invoke(IPC_CHANNELS.craftingSetState, { accountId: ACCOUNT_ID, state })).resolves.toMatchObject({
      success: false
    })
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('test_calculate_passesForce', async () => {
    await invoke(IPC_CHANNELS.craftingCalculate, { accountId: ACCOUNT_ID, force: true })

    expect(craftingService.calculate).toHaveBeenCalledWith(ACCOUNT_ID, { force: true })
  })

  it('test_exportCsv_shopping_writesSafeCsv', async () => {
    await expect(invoke(IPC_CHANNELS.craftingExportCsv, { accountId: ACCOUNT_ID, section: 'shopping' })).resolves.toMatchObject({
      success: true,
      data: '/downloads/list.csv'
    })
    expect(saveTextFile).toHaveBeenCalledWith({
      defaultFileName: 'gw-helper-shopping-list-2026-12-20.csv',
      format: 'csv',
      content: '"Item ID","Item","Count","Price each (copper)","Total (copper)"\n5,"\'=Mystic Coin",3,100,300\n'
    })
  })
})
