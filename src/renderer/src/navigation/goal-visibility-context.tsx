import { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { readStoredGoalVisibility, storeGoalVisibility } from '@renderer/navigation/goal-visibility.ts'
import type { GoalKind, GoalVisibility } from '@renderer/navigation/goal-visibility.ts'

interface GoalVisibilityContextValue {
  visibility: GoalVisibility
  setKindVisible: (kind: GoalKind, isVisible: boolean) => void
}

const GoalVisibilityContext = createContext<GoalVisibilityContextValue | null>(null)

/** App-wide choice of which legendary goal kinds are tracked in the sidebar and dashboard. */
export function GoalVisibilityProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [visibility, setVisibility] = useState<GoalVisibility>(readStoredGoalVisibility)

  const value = useMemo<GoalVisibilityContextValue>(
    () => ({
      visibility,
      setKindVisible: (kind, isVisible) => {
        const next = { ...visibility, [kind]: isVisible }
        storeGoalVisibility(next)
        setVisibility(next)
      }
    }),
    [visibility]
  )

  return <GoalVisibilityContext.Provider value={value}>{children}</GoalVisibilityContext.Provider>
}

export function useGoalVisibility(): GoalVisibilityContextValue {
  const context = useContext(GoalVisibilityContext)
  if (!context) throw new Error('useGoalVisibility must be used within a GoalVisibilityProvider')
  return context
}
