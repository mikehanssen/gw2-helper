import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { CLOSED_WIKI_STATE } from '@shared/wiki.ts'
import type { WikiState } from '@shared/wiki.ts'

interface WikiContextValue {
  state: WikiState
  /** True from the click until the panel is closed, so the chrome appears before the page loads. */
  isOpen: boolean
  open: (url: string) => void
  close: () => void
}

const WikiContext = createContext<WikiContextValue | null>(null)

export function WikiProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [state, setState] = useState<WikiState>(CLOSED_WIKI_STATE)
  const [isRequested, setIsRequested] = useState(false)

  useEffect(() => window.gwHelper.wiki.onState(setState), [])

  const open = useCallback((url: string) => {
    setIsRequested(true)
    void window.gwHelper.wiki.open(url)
  }, [])

  const close = useCallback(() => {
    setIsRequested(false)
    void window.gwHelper.wiki.close()
  }, [])

  const value = useMemo(() => ({ state, isOpen: isRequested || state.isOpen, open, close }), [state, isRequested, open, close])
  return <WikiContext value={value}>{children}</WikiContext>
}

export function useWiki(): WikiContextValue {
  const context = useContext(WikiContext)
  if (!context) throw new Error('useWiki must be used inside <WikiProvider>')
  return context
}
