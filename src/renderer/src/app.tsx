import { AppShell } from '@renderer/components/shell/app-shell.tsx'
import { LoginPage } from '@renderer/pages/login-page.tsx'
import { SessionProvider, useSession } from '@renderer/session/session-context.tsx'
import { ThemeProvider } from '@renderer/theme/theme-context.tsx'
import { UpdateProvider } from '@renderer/updates/update-context.tsx'

function AppContent() {
  const { activeAccount } = useSession()
  return activeAccount ? <AppShell /> : <LoginPage />
}

export function App() {
  return (
    <ThemeProvider>
      <UpdateProvider>
        <SessionProvider>
          <AppContent />
        </SessionProvider>
      </UpdateProvider>
    </ThemeProvider>
  )
}
