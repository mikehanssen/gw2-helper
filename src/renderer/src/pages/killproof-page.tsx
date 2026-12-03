import { useId, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher } from '@renderer/lib/use-account-resource.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { KILLPROOF_ORIGIN, sortKillproofItems, toKillproofProfileUrl } from '@shared/killproof.ts'
import type { KillproofItem, KillproofProfile, KillproofTitle, KillproofTotals } from '@shared/killproof.ts'

type Scope = 'own' | 'linked'

const SCOPE_OPTIONS: readonly { value: Scope; label: string }[] = [
  { value: 'own', label: 'This account' },
  { value: 'linked', label: 'All linked' }
]

const fetchProfile: AccountResourceFetcher<KillproofProfile> = (input) => window.gwHelper.killproof.getProfile(input)

function ItemSection({ title, items }: Readonly<{ title: string; items: readonly KillproofItem[] }>) {
  const headingId = useId()
  if (items.length === 0) return null
  return (
    <section className="kp-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="section-label">
        {title}
      </h2>
      <ul className="kp-grid">
        {sortKillproofItems(items).map((item) => (
          <li key={item.id} className={item.amount > 0 ? 'card kp-item' : 'card kp-item kp-item--empty'}>
            <span className="kp-item-name">{item.name || `Item ${item.id}`}</span>
            <span className="kp-item-amount">{item.amount.toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function TitleSection({ titles }: Readonly<{ titles: readonly KillproofTitle[] }>) {
  const headingId = useId()
  if (titles.length === 0) return null
  return (
    <section className="kp-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="section-label">
        Titles · {titles.length}
      </h2>
      <ul className="kp-titles">
        {titles.map((title) => (
          <li key={title.id} className="badge" title={title.mode ? `${title.mode} title` : undefined}>
            {title.name}
          </li>
        ))}
      </ul>
    </section>
  )
}

function TotalsView({ totals }: Readonly<{ totals: KillproofTotals }>) {
  const isEmpty = [totals.killproofs, totals.tokens, totals.coffers, totals.titles].every((list) => list.length === 0)
  if (isEmpty) return <p className="muted">killproof.me has no kill proofs for this account yet.</p>
  return (
    <>
      <ItemSection title="Kill proofs" items={totals.killproofs} />
      <ItemSection title="Raid tokens" items={totals.tokens} />
      <ItemSection title="Coffers" items={totals.coffers} />
      <TitleSection titles={totals.titles} />
    </>
  )
}

function ProfileLink({ href, label }: Readonly<{ href: string; label: string }>) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="btn btn--secondary">
      <ExternalLink size={16} strokeWidth={2} aria-hidden="true" />
      {label}
    </a>
  )
}

function KillproofView({ accountId, accountName }: Readonly<{ accountId: string; accountName: string }>) {
  const { data: profile, isLoading, error, refresh } = useAccountResource(accountId, true, fetchProfile)
  const [scope, setScope] = useState<Scope>('own')
  const now = useNow()

  const found = profile?.status === 'found' ? profile : null
  const linked = found?.linked ?? null
  const totals = found && (scope === 'linked' && linked ? linked.totals : found.own)

  const subtitle = found
    ? `KP id ${found.kpId}${
        found.lastRefresh ? ` · killproof.me synced ${relativeTime(new Date(found.lastRefresh), now)}` : ''
      }`
    : `Kill proofs, raid tokens and titles for ${accountName} from killproof.me.`

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">killproof.me</h1>
          <p className="muted">{subtitle}</p>
        </div>
        <div className="kp-actions">
          {found && <ProfileLink href={found.proofUrl} label="Open profile" />}
          <RefreshButton isLoading={isLoading} onClick={refresh} />
        </div>
      </header>

      <LoadError subject="killproof.me" error={error} hasData={profile !== null} />

      {!profile && isLoading ? (
        <div className="kp-grid" aria-busy="true">
          <Skeleton count={8} height={52} />
        </div>
      ) : profile?.status === 'not-found' ? (
        <div className="card card--padded kp-missing">
          <p>
            killproof.me has no public profile for <strong>{profile.accountName}</strong>. Either the account is not
            registered there, or its profile is private.
          </p>
          <ProfileLink href={toKillproofProfileUrl(profile.accountName)} label="Check on killproof.me" />
          <ProfileLink href={KILLPROOF_ORIGIN} label="Register on killproof.me" />
        </div>
      ) : totals ? (
        <>
          {linked && (
            <div className="kp-toolbar">
              <SegmentedControl label="Show totals for" options={SCOPE_OPTIONS} value={scope} onChange={setScope} size="small" />
              <span className="faint small">
                Linked: {linked.accounts.map((account) => account.accountName).join(', ')}
              </span>
            </div>
          )}
          <TotalsView totals={totals} />
        </>
      ) : null}
    </div>
  )
}

export function KillproofPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <KillproofView accountId={activeAccount.id} accountName={activeAccount.name} />
}
