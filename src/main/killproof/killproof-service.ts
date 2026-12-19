import { z } from 'zod'
import { KILLPROOF_ORIGIN } from '@shared/killproof.ts'
import type { KillproofProfile, KillproofTotals } from '@shared/killproof.ts'
import { createTtlCache } from '@main/cache/ttl-cache.ts'
import { DEFAULT_REQUEST_TIMEOUT_MS, DEFAULT_USER_AGENT } from '@main/http/defaults.ts'
import { fetchResponse } from '@main/http/fetch-json.ts'

const REQUEST_TIMEOUT_MS = DEFAULT_REQUEST_TIMEOUT_MS
/** killproof.me itself refreshes accounts from the GW2 API at most about every hour. */
const DEFAULT_TTL_MS = 10 * 60 * 1000
const HTTP_NOT_FOUND = 404

/** Token IDs are sometimes sent as strings. */
const itemSchema = z.object({ id: z.coerce.number().int(), name: z.string().default(''), amount: z.number().int() })
const titleSchema = z.object({ id: z.coerce.number().int(), name: z.string(), mode: z.string().default('') })
/** Null means "not available" (e.g. no valid API key on killproof.me); treated as empty. */
const itemsSchema = z.array(itemSchema).nullish().transform((items) => items ?? [])
const titlesSchema = z.array(titleSchema).nullish().transform((titles) => titles ?? [])

const totalsSchema = z.object({
  killproofs: itemsSchema,
  tokens: itemsSchema,
  coffers: itemsSchema,
  titles: titlesSchema
})

const profileResponseSchema = totalsSchema.extend({
  account_name: z.string(),
  kpid: z.string(),
  proof_url: z.string().optional(),
  last_refresh: z.string().nullish(),
  linked: z.array(z.object({ account_name: z.string(), kpid: z.string() })).nullish(),
  linked_totals: totalsSchema.nullish()
})

export class KillproofError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'KillproofError'
  }
}

export interface KillproofService {
  /** The account's killproof.me profile; cached for 10 minutes unless `force`. */
  getProfile: (accountId: string, options?: Readonly<{ force?: boolean }>) => Promise<KillproofProfile>
  clear: (accountId: string) => void
}

interface KillproofServiceDeps {
  getAccountName: (accountId: string) => Promise<string>
  fetchImpl?: typeof fetch
  userAgent?: string
  ttlMs?: number
  now?: () => Date
}

/** The account name only ever becomes one encoded path segment on KILLPROOF_ORIGIN. */
export function buildProfileUrl(accountName: string): string {
  return `${KILLPROOF_ORIGIN}/api/kp/${encodeURIComponent(accountName)}?lang=en`
}

function toTotals(totals: z.infer<typeof totalsSchema>): KillproofTotals {
  return { killproofs: totals.killproofs, tokens: totals.tokens, coffers: totals.coffers, titles: totals.titles }
}

/** killproof.me sends UTC timestamps without an offset ("2026-12-02T22:15:22"). */
export function toIsoTimestamp(value: string | null | undefined): string | null {
  if (!value) return null
  const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value)
  const date = new Date(hasOffset ? value : `${value}Z`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** Only https links on killproof.me are passed on; anything else falls back to the canonical profile page. */
function toSafeProofUrl(proofUrl: string | undefined, kpId: string): string {
  if (proofUrl?.startsWith(`${KILLPROOF_ORIGIN}/`)) return proofUrl
  return `${KILLPROOF_ORIGIN}/proof/${encodeURIComponent(kpId)}`
}

export function toKillproofProfile(body: unknown, fetchedAt: string): KillproofProfile {
  const parsed = profileResponseSchema.safeParse(body)
  if (!parsed.success) throw new KillproofError('Unexpected response from killproof.me.')
  const data = parsed.data
  const linkedAccounts = (data.linked ?? []).map((account) => ({ accountName: account.account_name, kpId: account.kpid }))
  return {
    status: 'found',
    fetchedAt,
    accountName: data.account_name,
    kpId: data.kpid,
    proofUrl: toSafeProofUrl(data.proof_url, data.kpid),
    lastRefresh: toIsoTimestamp(data.last_refresh),
    own: toTotals(data),
    linked:
      linkedAccounts.length > 0 && data.linked_totals
        ? { accounts: linkedAccounts, totals: toTotals(data.linked_totals) }
        : null
  }
}

export function createKillproofService({
  getAccountName,
  fetchImpl = fetch,
  userAgent = DEFAULT_USER_AGENT,
  ttlMs = DEFAULT_TTL_MS,
  now = () => new Date()
}: Readonly<KillproofServiceDeps>): KillproofService {
  const profiles = createTtlCache<string, KillproofProfile>({ ttlMs, now })

  async function download(accountId: string): Promise<KillproofProfile> {
    const accountName = await getAccountName(accountId)
    const response = await fetchResponse(fetchImpl, buildProfileUrl(accountName), {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
      timeoutMs: REQUEST_TIMEOUT_MS,
      networkError: () => new KillproofError('Could not reach killproof.me. Check your connection.')
    })
    const fetchedAt = now().toISOString()
    if (response.status === HTTP_NOT_FOUND) return { status: 'not-found', fetchedAt, accountName }
    if (!response.ok) throw new KillproofError(`killproof.me returned an error (HTTP ${response.status}).`)
    return toKillproofProfile(await response.json().catch(() => null), fetchedAt)
  }

  return {
    getProfile: (accountId, options) => profiles.getOrLoad(accountId, () => download(accountId), options),
    clear: (accountId) => {
      profiles.delete(accountId)
    }
  }
}
