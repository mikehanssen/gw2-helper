import { ResourceSectionHead } from '@renderer/components/dashboard/resource-section-head.tsx'
import type { ChecklistState } from '@renderer/components/dashboard/use-checklist.ts'
import type { ProvisionerTokensState } from '@renderer/components/dashboard/use-provisioner-tokens.ts'
import { CopyButton } from '@renderer/components/ui/copy-button.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { countdown, formatGold } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { nextWeeklyReset } from '@shared/legendary/eta/reset.ts'
import { encodeMapChatLink } from '@shared/map-chat-link.ts'
import {
  PROVISIONER_TOKEN_MAX_COPPER,
  PROVISIONER_TRADES_PER_WEEK,
  affordableProvisionerTokens
} from '@shared/provisioner-tokens.ts'
import type { ProvisionerMerchantTokens, ProvisionerToken, ProvisionerTokens } from '@shared/provisioner-tokens.ts'
import { toWikiPagePath, toWikiUrl } from '@shared/wiki.ts'

const ICON_SIZE = 24

interface TokenRowProps {
  token: ProvisionerToken
  isDone: boolean
  onToggle: (isDone: boolean) => void
}

function TokenRow({ token, isDone, onToggle }: Readonly<TokenRowProps>) {
  const { open } = useWiki()

  return (
    <li className={isDone ? 'provisioner-tab provisioner-tab--done' : 'provisioner-tab'}>
      <label className="provisioner-check">
        <input type="checkbox" checked={isDone} onChange={(event) => onToggle(event.target.checked)} />
        {token.tab}
      </label>
      <button
        type="button"
        className="link-button provisioner-item"
        data-rarity={token.rarity?.toLowerCase()}
        onClick={() => open(toWikiUrl(toWikiPagePath(token.itemName)))}
      >
        {token.icon && <img src={token.icon} alt="" width={ICON_SIZE} height={ICON_SIZE} loading="lazy" />}
        {token.quantity > 1 && `${token.quantity} × `}
        {token.itemName}
      </button>
      <span className="provisioner-cost">{formatGold(token.cost)}</span>
    </li>
  )
}

interface MerchantGroupProps {
  merchant: ProvisionerMerchantTokens
  progress: ChecklistState
}

function MerchantGroup({ merchant, progress }: Readonly<MerchantGroupProps>) {
  const doneCount = merchant.tokens.filter((token) => progress.done.has(token.tab)).length

  return (
    <li className="provisioner-merchant">
      <div className="provisioner-merchant-head">
        <span className="provisioner-merchant-name">
          {merchant.merchant}
          <span className="faint small">
            {' '}
            · {merchant.location} · {doneCount} / {merchant.tokens.length} done
          </span>
        </span>
        <span className="provisioner-waypoint">
          <span className="faint small">{merchant.waypoint}</span>
          <CopyButton
            text={encodeMapChatLink(merchant.waypointId)}
            label={encodeMapChatLink(merchant.waypointId)}
            ariaLabel={`Copy chat link for ${merchant.waypoint}`}
          />
        </span>
      </div>
      <ul className="provisioner-tabs">
        {merchant.tokens.map((token) => (
          <TokenRow
            key={token.tab}
            token={token}
            isDone={progress.done.has(token.tab)}
            onToggle={(isDone) => progress.setDone(token.tab, isDone)}
          />
        ))}
      </ul>
    </li>
  )
}

interface ProvisionerTokensCardProps {
  overview: ProvisionerTokens
  progress: ChecklistState
  now: Date
}

function ProvisionerTokensCard({ overview, progress, now }: Readonly<ProvisionerTokensCardProps>) {
  const merchants = affordableProvisionerTokens(overview.merchants)
  const tabs = merchants.flatMap((merchant) => merchant.tokens)
  const doneCount = tabs.filter((token) => progress.done.has(token.tab)).length
  const threshold = formatGold(PROVISIONER_TOKEN_MAX_COPPER)

  return (
    <div className="card provisioner-card">
      <div className="provisioner-card-head">
        <span className="provisioner-count">
          {doneCount} / {tabs.length} tabs under {threshold} done
          <span className="faint small"> · {PROVISIONER_TRADES_PER_WEEK} trades each per week</span>
        </span>
        <span className="faint small">Resets in {countdown(nextWeeklyReset(now), now)}</span>
      </div>

      {merchants.length > 0 ? (
        <ul className="provisioner-merchants">
          {merchants.map((merchant) => (
            <MerchantGroup key={merchant.merchant} merchant={merchant} progress={progress} />
          ))}
        </ul>
      ) : (
        <p className="muted small">No provisioner token costs less than {threshold} right now.</p>
      )}
    </div>
  )
}

interface ProvisionerTokensSectionProps {
  state: ProvisionerTokensState
  progress: ChecklistState
}

export function ProvisionerTokensSection({ state, progress }: Readonly<ProvisionerTokensSectionProps>) {
  const { data: overview, isLoading, error, refresh } = state
  const now = useNow()

  return (
    <section aria-labelledby="provisioner-tokens-title">
      <ResourceSectionHead
        titleId="provisioner-tokens-title"
        title="Provisioner tokens"
        fetchedAt={overview?.fetchedAt ?? null}
        isLoading={isLoading}
        onRefresh={refresh}
        now={now}
      />
      <LoadError subject="the provisioner token prices" error={error} className="resource-error" />
      <LoadError subject="the provisioner check marks" error={progress.error} className="resource-error" />
      {overview ? (
        <ProvisionerTokensCard overview={overview} progress={progress} now={now} />
      ) : (
        !error && (
          <div className="card provisioner-card" aria-busy="true">
            <Skeleton count={4} height={32} />
          </div>
        )
      )}
    </section>
  )
}
