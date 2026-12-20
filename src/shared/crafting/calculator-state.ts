import { MAX_CALCULATOR_AMOUNT, MAX_CALCULATOR_ITEMS, calculatorStateSchema } from '@shared/crafting/types.ts'
import type {
  CalculatedNode,
  CalculatorOptions,
  CalculatorState,
  NodeOverride,
  ShoppingOrder
} from '@shared/crafting/types.ts'

export const DEFAULT_CALCULATOR_STATE: CalculatorState = calculatorStateSchema.parse({})

function clampAmount(amount: number): number {
  return Math.min(MAX_CALCULATOR_AMOUNT, Math.max(1, Math.round(amount)))
}

/** Adds a target, or raises the amount of one already in the list. */
export function withTarget(state: Readonly<CalculatorState>, itemId: number, amount = 1): CalculatorState {
  const existing = state.targets.find((target) => target.itemId === itemId)
  if (existing) return withTargetAmount(state, itemId, existing.amount + amount)
  if (state.targets.length >= MAX_CALCULATOR_ITEMS) return state
  return { ...state, targets: [...state.targets, { itemId, amount: clampAmount(amount) }] }
}

export function withTargetAmount(state: Readonly<CalculatorState>, itemId: number, amount: number): CalculatorState {
  return {
    ...state,
    targets: state.targets.map((target) =>
      target.itemId === itemId ? { ...target, amount: clampAmount(amount) } : target
    )
  }
}

/** Swaps the item of one row, keeping its amount; merges into an existing row for the same item. */
export function withTargetItem(state: Readonly<CalculatorState>, fromItemId: number, toItemId: number): CalculatorState {
  if (fromItemId === toItemId) return state
  const from = state.targets.find((target) => target.itemId === fromItemId)
  if (!from) return withTarget(state, toItemId)
  const withoutFrom = withoutTarget(state, fromItemId)
  if (withoutFrom.targets.some((target) => target.itemId === toItemId)) {
    return withTarget(withoutFrom, toItemId, from.amount)
  }
  const targets = state.targets.map((target) => (target.itemId === fromItemId ? { ...target, itemId: toItemId } : target))
  return dropStalePaths({ ...state, targets })
}

export function withoutTarget(state: Readonly<CalculatorState>, itemId: number): CalculatorState {
  return dropStalePaths({ ...state, targets: state.targets.filter((target) => target.itemId !== itemId) })
}

/** Overrides and expanded nodes belong to a target's tree; drop them once the target is gone. */
function dropStalePaths(state: Readonly<CalculatorState>): CalculatorState {
  const roots = new Set(state.targets.map((target) => String(target.itemId)))
  const isLive = (path: string): boolean => roots.has(path.split('/')[0] ?? '')
  return {
    ...state,
    overrides: Object.fromEntries(Object.entries(state.overrides).filter(([path]) => isLive(path))),
    expanded: state.expanded.filter(isLive)
  }
}

export function withOption<K extends keyof CalculatorOptions>(
  state: Readonly<CalculatorState>,
  key: K,
  value: CalculatorOptions[K]
): CalculatorState {
  return { ...state, options: { ...state.options, [key]: value } }
}

/** Null clears the override so the node goes back to the cheapest choice. */
export function withOverride(state: Readonly<CalculatorState>, path: string, override: NodeOverride | null): CalculatorState {
  const { [path]: _previous, ...others } = state.overrides
  return { ...state, overrides: override === null ? others : { ...others, [path]: override } }
}

function craftablePaths(node: Readonly<CalculatedNode>): string[] {
  const own = node.canCraft ? [node.path] : []
  return [...own, ...node.components.flatMap(craftablePaths)]
}

/** "Best path" clears every override; "Craft all" crafts every craftable node; "Buy all" buys each target's parts. */
export function withTreeMode(
  state: Readonly<CalculatorState>,
  trees: readonly CalculatedNode[],
  mode: 'best' | 'craft' | 'buy'
): CalculatorState {
  if (mode === 'best') return { ...state, overrides: {} }
  if (mode === 'craft') {
    return { ...state, overrides: Object.fromEntries(trees.flatMap(craftablePaths).map((path) => [path, 'craft'])) }
  }
  const parts = trees.flatMap((tree) => tree.components.filter((part) => part.kind === 'item'))
  return { ...state, overrides: Object.fromEntries(parts.map((part) => [part.path, 'buy'])) }
}

function toggled<T>(values: readonly T[], value: T, isOn: boolean): T[] {
  const rest = values.filter((existing) => existing !== value)
  return isOn ? [...rest, value] : rest
}

export function withExpanded(state: Readonly<CalculatorState>, path: string, isExpanded: boolean): CalculatorState {
  return { ...state, expanded: toggled(state.expanded, path, isExpanded) }
}

function expandablePaths(node: Readonly<CalculatedNode>): string[] {
  if (node.components.length === 0) return []
  return [node.path, ...node.components.flatMap(expandablePaths)]
}

export function withAllExpanded(
  state: Readonly<CalculatorState>,
  trees: readonly CalculatedNode[],
  isExpanded: boolean
): CalculatorState {
  return { ...state, expanded: isExpanded ? trees.flatMap(expandablePaths) : [] }
}

export function withShoppingChecked(state: Readonly<CalculatorState>, itemId: number, isChecked: boolean): CalculatorState {
  return { ...state, checkedShopping: toggled(state.checkedShopping, itemId, isChecked) }
}

export function withStepChecked(state: Readonly<CalculatorState>, key: string, isChecked: boolean): CalculatorState {
  return { ...state, checkedSteps: toggled(state.checkedSteps, key, isChecked) }
}

export function withShoppingOrder(state: Readonly<CalculatorState>, order: ShoppingOrder): CalculatorState {
  return { ...state, shoppingOrder: order }
}

export function withFlag(
  state: Readonly<CalculatorState>,
  key: 'hideUnlockedRecipes' | 'autoRefresh',
  value: boolean
): CalculatorState {
  return { ...state, [key]: value }
}

/** Identifies the inputs a calculation depends on; UI-only fields (expanded, checked rows, order) don't change it. */
export function calculationKey(state: Readonly<CalculatorState>): string {
  return JSON.stringify([state.targets, state.options, state.overrides])
}
