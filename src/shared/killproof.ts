export const KILLPROOF_ORIGIN = 'https://killproof.me'

/** A killproof.me counter: kill proofs, raid tokens or coffers, keyed by GW2 item ID. */
export interface KillproofItem {
  id: number
  name: string
  amount: number
}

export interface KillproofTitle {
  id: number
  name: string
  /** e.g. "raid" or "fractal". */
  mode: string
}

export interface KillproofTotals {
  killproofs: KillproofItem[]
  tokens: KillproofItem[]
  coffers: KillproofItem[]
  titles: KillproofTitle[]
}

export interface KillproofLinkedAccount {
  accountName: string
  kpId: string
}

export type KillproofProfile =
  | {
      status: 'found'
      fetchedAt: string
      accountName: string
      kpId: string
      proofUrl: string
      /** ISO time killproof.me last pulled the account from the GW2 API; null when it never did. */
      lastRefresh: string | null
      own: KillproofTotals
      /** Linked accounts and their combined totals (own account included); null when nothing is linked. */
      linked: { accounts: KillproofLinkedAccount[]; totals: KillproofTotals } | null
    }
  /** killproof.me answers 404 both for unknown accounts and private profiles. */
  | { status: 'not-found'; fetchedAt: string; accountName: string }

/** Path segments are encoded so an account name can never change the host or path. */
export function toKillproofProfileUrl(accountName: string): string {
  return `${KILLPROOF_ORIGIN}/proof/${encodeURIComponent(accountName)}`
}

/** Counters the account has first, then by name, so empty rows sink to the bottom. */
export function sortKillproofItems(items: readonly KillproofItem[]): KillproofItem[] {
  return [...items].sort((a, b) => Number(b.amount > 0) - Number(a.amount > 0) || a.name.localeCompare(b.name))
}
