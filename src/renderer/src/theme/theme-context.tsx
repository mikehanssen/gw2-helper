import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  applyTheme,
  onSystemThemeChange,
  readStoredPreference,
  resolveTheme,
  storePreference
} from '@renderer/theme/theme.ts'
import type { ThemePreference } from '@renderer/theme/theme.ts'

interface ThemeContextValue {
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference)

  // Layout effect so the first paint already uses the chosen palette.
  useLayoutEffect(() => {
    applyTheme(resolveTheme(preference))
  }, [preference])

  useEffect(() => {
    if (preference !== 'system') return
    return onSystemThemeChange(() => applyTheme(resolveTheme('system')))
  }, [preference])

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      setPreference: (next) => {
        storePreference(next)
        setPreferenceState(next)
      }
    }),
    [preference]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
