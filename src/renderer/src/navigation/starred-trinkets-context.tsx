import { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { readStoredStarredTrinkets, storeStarredTrinkets, withStarred } from '@renderer/navigation/starred-trinkets.ts'
import type { TrinketId } from '@shared/legendary/tracker-types.ts'

interface StarredTrinketsContextValue {
  starred: readonly TrinketId[]
  isStarred: (trinketId: TrinketId) => boolean
  setStarred: (trinketId: TrinketId, isStarred: boolean) => void
}

const StarredTrinketsContext = createContext<StarredTrinketsContextValue | null>(null)

/** App-wide choice of which legendary trinkets are pinned under Legendary trinkets in the sidebar. */
export function StarredTrinketsProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [starred, setStarredList] = useState<readonly TrinketId[]>(readStoredStarredTrinkets)

  const value = useMemo<StarredTrinketsContextValue>(
    () => ({
      starred,
      isStarred: (trinketId) => starred.includes(trinketId),
      setStarred: (trinketId, isStarred) => {
        const next = withStarred(starred, trinketId, isStarred)
        storeStarredTrinkets(next)
        setStarredList(next)
      }
    }),
    [starred]
  )

  return <StarredTrinketsContext.Provider value={value}>{children}</StarredTrinketsContext.Provider>
}

export function useStarredTrinkets(): StarredTrinketsContextValue {
  const context = useContext(StarredTrinketsContext)
  if (!context) throw new Error('useStarredTrinkets must be used within a StarredTrinketsProvider')
  return context
}
