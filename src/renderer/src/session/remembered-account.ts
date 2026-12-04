const REMEMBERED_ACCOUNT_STORAGE_KEY = 'gw-helper.remembered-account'

export function readRememberedAccountId(): string | null {
  try {
    const stored = window.localStorage.getItem(REMEMBERED_ACCOUNT_STORAGE_KEY)
    return stored === null || stored === '' ? null : stored
  } catch {
    return null
  }
}

export function storeRememberedAccountId(accountId: string): void {
  try {
    window.localStorage.setItem(REMEMBERED_ACCOUNT_STORAGE_KEY, accountId)
  } catch {
    // The session still works; the user just has to pick the account again on next launch.
  }
}

export function clearRememberedAccountId(): void {
  try {
    window.localStorage.removeItem(REMEMBERED_ACCOUNT_STORAGE_KEY)
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}
