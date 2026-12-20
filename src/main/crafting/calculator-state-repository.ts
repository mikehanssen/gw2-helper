import { DEFAULT_CALCULATOR_STATE } from '@shared/crafting/calculator-state.ts'
import { calculatorStateSchema } from '@shared/crafting/types.ts'
import type { CalculatorState } from '@shared/crafting/types.ts'
import { createFileAccountValueRepository } from '@main/storage/account-value-repository.ts'
import type { AccountValueRepository } from '@main/storage/account-value-repository.ts'

/** Returns the default (empty) calculator for accounts that have never saved one. */
export type CalculatorStateRepository = AccountValueRepository<CalculatorState>

export function createFileCalculatorStateRepository(filePath: string): CalculatorStateRepository {
  return createFileAccountValueRepository({
    filePath,
    schema: calculatorStateSchema,
    defaultValue: DEFAULT_CALCULATOR_STATE,
    label: 'Crafting calculator store'
  })
}
