const EXPANSION_NAMES: Readonly<Record<string, string>> = {
  HeartOfThorns: 'Heart of Thorns',
  PathOfFire: 'Path of Fire',
  EndOfDragons: 'End of Dragons',
  SecretsOfTheObscure: 'Secrets of the Obscure',
  JanthirWilds: 'Janthir Wilds'
}

const EXPANSION_SHORT: Readonly<Record<string, string>> = {
  HeartOfThorns: 'HoT',
  PathOfFire: 'PoF',
  EndOfDragons: 'EoD',
  SecretsOfTheObscure: 'SotO',
  JanthirWilds: 'JW'
}

const KEY_STORAGE_BY_PLATFORM: Readonly<Record<string, string>> = {
  darwin: 'macOS Keychain',
  win32: 'Windows DPAPI'
}

/** "Spirit Noroelle.3760" → "SN". */
export function initials(accountName: string): string {
  const words = accountName.split('.')[0]?.split(/\s+/).filter(Boolean) ?? []
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

/** "Spirit Noroelle.3760" → "Spirit". */
export function firstName(accountName: string): string {
  return accountName.split(/[\s.]/)[0] ?? accountName
}

/** Expansions from /v2/account `access`, in release order. Base-game entries are left out. */
export function expansions(access: readonly string[]): string[] {
  return Object.keys(EXPANSION_NAMES).filter((key) => access.includes(key))
}

export function expansionName(key: string): string {
  return EXPANSION_NAMES[key] ?? key
}

export function expansionSummary(access: readonly string[]): string {
  const owned = expansions(access)
  if (owned.length === 0) return 'Core game'
  return `Core + ${owned.map((key) => EXPANSION_SHORT[key] ?? key).join(', ')}`
}

export function keyStorageLabel(platform: string): string {
  return KEY_STORAGE_BY_PLATFORM[platform] ?? 'Secret Service (libsecret)'
}

export function relativeTime(date: Date, now: Date): string {
  const minutes = Math.round((now.getTime() - date.getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return date.toLocaleDateString()
}
