import { AppShell } from '@renderer/components/shell/app-shell.tsx'
import { GoalVisibilityProvider } from '@renderer/navigation/goal-visibility-context.tsx'
import { StarredTrinketsProvider } from '@renderer/navigation/starred-trinkets-context.tsx'
import { LoginPage } from '@renderer/pages/login-page.tsx'
import { SessionProvider, useSession } from '@renderer/session/session-context.tsx'
import { ThemeProvider } from '@renderer/theme/theme-context.tsx'
import { UpdateProvider } from '@renderer/updates/update-context.tsx'

function AppContent() {
  const { activeAccount, isLoading } = useSession()
  // Render nothing while the remembered account is restored so the login page doesn't flash.
  if (isLoading) return null
  return activeAccount ? <AppShell /> : <LoginPage />
}

export function App() {
  return (
    <ThemeProvider>
      <UpdateProvider>
        <GoalVisibilityProvider>
          <StarredTrinketsProvider>
            <SessionProvider>
              <AppContent />
            </SessionProvider>
          </StarredTrinketsProvider>
        </GoalVisibilityProvider>
      </UpdateProvider>
    </ThemeProvider>
  )
}
