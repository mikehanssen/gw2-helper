import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { ItemRef } from '@shared/characters.ts'
import { DEFAULT_CALCULATOR_STATE, calculationKey } from '@shared/crafting/calculator-state.ts'
import type { CalculatorState, CraftingResult, CurrencyRef } from '@shared/crafting/types.ts'

/** Typing an amount or toggling several options in a row is saved and recalculated once. */
const SAVE_DEBOUNCE_MS = 400

type StateUpdater = (current: CalculatorState) => CalculatorState

interface CraftingContextValue {
  accountId: string
  state: CalculatorState
  isStateLoaded: boolean
  update: (updater: StateUpdater) => void
  result: CraftingResult | null
  /** True when `result` was calculated for the current targets, options and overrides. */
  isResultCurrent: boolean
  isCalculating: boolean
  error: string | null
  /** Recalculates now; `force` refetches owned items. */
  recalculate: (force: boolean) => void
  /** Names and icons for the targets, including ones picked before their first calculation. */
  itemRef: (itemId: number) => ItemRef
  currencyRef: (currencyId: number) => CurrencyRef
  rememberItem: (item: ItemRef) => void
}

const CraftingContext = createContext<CraftingContextValue | null>(null)

function placeholderItem(itemId: number): ItemRef {
  return { itemId, name: `Item #${itemId}`, icon: null, rarity: null }
}

/**
 * The account's calculator, loaded once and kept above the page so its state and last result survive navigation.
 * Edits apply at once and are saved after a short pause; the main process persists them per account.
 */
export function CraftingCalculatorProvider({ accountId, children }: Readonly<{ accountId: string; children: ReactNode }>) {
  const [state, setState] = useState<CalculatorState>(DEFAULT_CALCULATOR_STATE)
  const [isStateLoaded, setIsStateLoaded] = useState(false)
  const [result, setResult] = useState<CraftingResult | null>(null)
  const [resultKey, setResultKey] = useState<string | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pickedItems, setPickedItems] = useState<ReadonlyMap<number, ItemRef>>(new Map())
  const stateRef = useRef(state)
  stateRef.current = state
  const resultKeyRef = useRef(resultKey)
  resultKeyRef.current = resultKey
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const calculationId = useRef(0)

  useEffect(() => {
    let isCurrent = true
    window.gwHelper.crafting
      .getState(accountId)
      .then((loaded) => {
        if (!isCurrent) return
        setState(unwrap(loaded))
        setIsStateLoaded(true)
      })
      .catch((caught: unknown) => {
        if (isCurrent) setError(toErrorMessage(caught))
      })
    return () => {
      isCurrent = false
    }
  }, [accountId])

  const recalculate = useCallback(
    (force: boolean) => {
      const id = ++calculationId.current
      const key = calculationKey(stateRef.current)
      setIsCalculating(true)
      window.gwHelper.crafting
        .calculate({ accountId, force })
        .then((calculated) => {
          if (id !== calculationId.current) return
          setResult(unwrap(calculated))
          setResultKey(key)
          setError(null)
        })
        .catch((caught: unknown) => {
          if (id === calculationId.current) setError(toErrorMessage(caught))
        })
        .finally(() => {
          if (id === calculationId.current) setIsCalculating(false)
        })
    },
    [accountId]
  )

  const save = useCallback(async () => {
    saveTimer.current = null
    const saved = stateRef.current
    try {
      unwrap(await window.gwHelper.crafting.setState({ accountId, state: saved }))
      if (calculationKey(saved) !== resultKeyRef.current) recalculate(false)
    } catch (caught) {
      setError(toErrorMessage(caught))
    }
  }, [accountId, recalculate])
  const saveRef = useRef(save)
  saveRef.current = save

  const update = useCallback(
    (updater: StateUpdater) => {
      setState((current) => {
        const next = updater(current)
        stateRef.current = next
        return next
      })
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => void save(), SAVE_DEBOUNCE_MS)
    },
    [save]
  )

  // The provider is keyed by account, so unmounting means the account switched: write a pending edit right away.
  useEffect(
    () => () => {
      if (!saveTimer.current) return
      clearTimeout(saveTimer.current)
      void saveRef.current()
    },
    []
  )

  const rememberItem = useCallback((item: ItemRef) => {
    setPickedItems((current) => new Map([...current, [item.itemId, item]]))
  }, [])

  const itemRef = useCallback(
    (itemId: number) => result?.items[itemId] ?? pickedItems.get(itemId) ?? placeholderItem(itemId),
    [result, pickedItems]
  )

  const currencyRef = useCallback(
    (currencyId: number) => result?.currencies[currencyId] ?? { id: currencyId, name: `Currency #${currencyId}`, icon: '' },
    [result]
  )

  const isResultCurrent = resultKey !== null && resultKey === calculationKey(state)
  const value = useMemo(
    () => ({
      accountId,
      state,
      isStateLoaded,
      update,
      result,
      isResultCurrent,
      isCalculating,
      error,
      recalculate,
      itemRef,
      currencyRef,
      rememberItem
    }),
    [
      accountId,
      state,
      isStateLoaded,
      update,
      result,
      isResultCurrent,
      isCalculating,
      error,
      recalculate,
      itemRef,
      currencyRef,
      rememberItem
    ]
  )
  return <CraftingContext value={value}>{children}</CraftingContext>
}

export function useCraftingCalculator(): CraftingContextValue {
  const context = useContext(CraftingContext)
  if (!context) throw new Error('useCraftingCalculator must be used inside <CraftingCalculatorProvider>')
  return context
}
