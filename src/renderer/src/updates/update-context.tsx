import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { UpdateState } from '@shared/updates.ts'

interface UpdateContextValue {
  /** Null until the main process has answered. */
  state: UpdateState | null
  /** The last failed action (check, download, install, setting), cleared by the next one. */
  actionError: string | null
  check: () => Promise<void>
  download: () => Promise<void>
  install: () => Promise<void>
  setIncludePrereleases: (includePrereleases: boolean) => Promise<void>
}

const UpdateContext = createContext<UpdateContextValue | null>(null)

export function UpdateProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [state, setState] = useState<UpdateState | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = window.gwHelper.updates.onState(setState)
    window.gwHelper.updates
      .getState()
      .then((result) => setState(unwrap(result)))
      .catch((error: unknown) => setActionError(toErrorMessage(error)))
    return unsubscribe
  }, [])

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setActionError(null)
    try {
      await action()
    } catch (error) {
      setActionError(toErrorMessage(error))
    }
  }, [])

  const check = useCallback(() => run(async () => unwrap(await window.gwHelper.updates.check())), [run])
  const download = useCallback(() => run(async () => unwrap(await window.gwHelper.updates.download())), [run])
  const install = useCallback(() => run(async () => unwrap(await window.gwHelper.updates.install())), [run])
  const setIncludePrereleases = useCallback(
    (includePrereleases: boolean) =>
      run(async () => unwrap(await window.gwHelper.updates.setIncludePrereleases(includePrereleases))),
    [run]
  )

  const value = useMemo(
    () => ({ state, actionError, check, download, install, setIncludePrereleases }),
    [state, actionError, check, download, install, setIncludePrereleases]
  )
  return <UpdateContext.Provider value={value}>{children}</UpdateContext.Provider>
}

export function useUpdates(): UpdateContextValue {
  const context = useContext(UpdateContext)
  if (!context) throw new Error('useUpdates must be used inside UpdateProvider')
  return context
}
