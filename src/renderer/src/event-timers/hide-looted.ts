const HIDE_LOOTED_STORAGE_KEY = 'gw-helper.event-timers-hide-looted'

/** Anything but a stored `true` shows looted events, so a corrupt value never hides content. */
export function parseHideLooted(raw: string | null): boolean {
  return raw === 'true'
}

export function readStoredHideLooted(): boolean {
  try {
    return parseHideLooted(window.localStorage.getItem(HIDE_LOOTED_STORAGE_KEY))
  } catch {
    return false
  }
}

export function storeHideLooted(isHidden: boolean): void {
  try {
    window.localStorage.setItem(HIDE_LOOTED_STORAGE_KEY, String(isHidden))
  } catch {
    // The choice still applies for this session; it only falls back to the default on next launch.
  }
}
