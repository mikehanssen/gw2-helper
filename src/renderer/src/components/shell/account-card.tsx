import { useRef, useState } from 'react'
import type { KeyboardEvent, ToggleEvent } from 'react'
import { Check, Settings, UserPlus } from 'lucide-react'
import { initials } from '@renderer/lib/account-format.ts'
import { syncLabel } from '@renderer/lib/sync-label.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { useSync } from '@renderer/sync/sync-context.tsx'
import type { AccountSummary } from '@shared/account.ts'

const MENU_ID = 'account-switcher'
const MENU_ITEM_SELECTOR = '[role^="menuitem"]:not(:disabled)'

function menuItems(menu: HTMLElement): HTMLElement[] {
  return [...menu.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR)]
}

/** Arrow keys, Home and End move between items; Escape and outside clicks come from the native popover. */
function handleMenuKey(event: KeyboardEvent<HTMLElement>) {
  const items = menuItems(event.currentTarget)
  const current = items.indexOf(document.activeElement as HTMLElement)
  const target = {
    ArrowDown: (current + 1) % items.length,
    ArrowUp: (current - 1 + items.length) % items.length,
    Home: 0,
    End: items.length - 1
  }[event.key]
  if (target === undefined) return
  event.preventDefault()
  items[target]?.focus()
}

export function AccountCard() {
  const { activeAccount, accounts, login, isOffline } = useSession()
  const { status, lastSyncedAt } = useSync()
  const { navigate } = useNavigation()
  const now = useNow()
  const menuRef = useRef<HTMLDivElement>(null)
  const [switchingId, setSwitchingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  if (!activeAccount) return null

  const closeMenu = () => menuRef.current?.hidePopover()

  const switchTo = async (account: AccountSummary) => {
    if (account.id === activeAccount.id) {
      closeMenu()
      return
    }
    setSwitchingId(account.id)
    setError(null)
    try {
      await login(account.id)
      closeMenu()
    } catch (loginError) {
      setError(toErrorMessage(loginError))
    } finally {
      setSwitchingId(null)
    }
  }

  const manageAccounts = () => {
    closeMenu()
    navigate({ name: 'settings', tab: 'accounts' })
  }

  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    if (event.newState === 'open') menuItems(event.currentTarget)[0]?.focus()
    else setError(null)
  }

  return (
    <>
      <button
        type="button"
        className="account-card"
        popoverTarget={MENU_ID}
        aria-haspopup="menu"
        aria-label={`Account: ${activeAccount.name}. Switch or manage accounts`}
      >
        <span className="avatar" aria-hidden="true">
          {initials(activeAccount.name)}
        </span>
        <span className="account-card-text">
          <span className="account-card-name">{activeAccount.name}</span>
          <span className="account-card-sync">
            <span className={`sync-dot sync-dot--${isOffline ? 'offline' : status}`} aria-hidden="true" />
            {isOffline ? 'Offline' : syncLabel(status, lastSyncedAt, now)}
          </span>
        </span>
      </button>
      <div
        ref={menuRef}
        id={MENU_ID}
        popover="auto"
        role="menu"
        aria-label="Accounts"
        className="card account-menu"
        onKeyDown={handleMenuKey}
        onToggle={handleToggle}
      >
        {accounts.length > 1 &&
          accounts.map((account) => {
            const isActive = account.id === activeAccount.id
            return (
              <button
                key={account.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                className="account-menu-item"
                disabled={switchingId !== null}
                onClick={() => void switchTo(account)}
              >
                <span className="avatar avatar--small" aria-hidden="true">
                  {initials(account.name)}
                </span>
                <span className="account-menu-name">{account.name}</span>
                {switchingId === account.id ? (
                  <span className="small muted">Verifying…</span>
                ) : (
                  isActive && <Check size={16} aria-hidden="true" />
                )}
              </button>
            )
          })}
        {error && (
          <p className="error-text small account-menu-error" role="alert">
            {error}
          </p>
        )}
        {accounts.length > 1 && <hr className="account-menu-divider" />}
        <button type="button" role="menuitem" className="account-menu-item" onClick={manageAccounts}>
          <Settings size={16} aria-hidden="true" />
          <span className="account-menu-name">Manage accounts…</span>
        </button>
        <button type="button" role="menuitem" className="account-menu-item" onClick={manageAccounts}>
          <UserPlus size={16} aria-hidden="true" />
          <span className="account-menu-name">Add account…</span>
        </button>
      </div>
    </>
  )
}
