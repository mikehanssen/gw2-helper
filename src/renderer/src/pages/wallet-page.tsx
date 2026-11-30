import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { formatGold } from '@renderer/lib/format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { COIN_CURRENCY_ID, filterCurrencies } from '@shared/wallet.ts'
import type { WalletCurrency, WalletOverview, WalletSort } from '@shared/wallet.ts'

/** Coin, Karma, Gem, Laurel and Spirit Shard: the balances most players check first. */
const HIGHLIGHT_IDS: readonly number[] = [1, 2, 4, 3, 23]

const SHOW_OPTIONS: readonly { value: 'owned' | 'all'; label: string }[] = [
  { value: 'owned', label: 'Owned' },
  { value: 'all', label: 'All' }
]

const SORT_OPTIONS: readonly { value: WalletSort; label: string }[] = [
  { value: 'game', label: 'Game order' },
  { value: 'name', label: 'Name' },
  { value: 'amount', label: 'Amount' }
]

function formatAmount(currency: WalletCurrency): string {
  return currency.id === COIN_CURRENCY_ID ? formatGold(currency.amount) : currency.amount.toLocaleString()
}

function useWalletOverview(accountId: string) {
  const [overview, setOverview] = useState<WalletOverview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (force: boolean) => {
      setIsLoading(true)
      setError(null)
      try {
        setOverview(unwrap(await window.gwHelper.wallet.getOverview({ accountId, force })))
      } catch (caught) {
        setError(toErrorMessage(caught))
      } finally {
        setIsLoading(false)
      }
    },
    [accountId]
  )

  useEffect(() => {
    void load(false)
  }, [load])

  return { overview, isLoading, error, refresh: () => void load(true) }
}

function CurrencyCard({ currency }: Readonly<{ currency: WalletCurrency }>) {
  return (
    <li className={currency.amount > 0 ? 'card currency-card' : 'card currency-card currency-card--empty'}>
      <img src={currency.icon} alt="" width={36} height={36} loading="lazy" className="currency-icon" />
      <div className="currency-body">
        <div className="currency-head">
          <WikiLink path={currency.name.replace(/ /g, '_')} className="currency-name" ariaLabel={`${currency.name} on the wiki`}>
            {currency.name}
          </WikiLink>
          <span className="currency-amount">{formatAmount(currency)}</span>
        </div>
        {currency.description && <p className="currency-description">{currency.description}</p>}
      </div>
    </li>
  )
}

export function WalletPage() {
  const { activeAccount } = useSession()
  const { overview, isLoading, error, refresh } = useWalletOverview(activeAccount?.id ?? '')
  const [query, setQuery] = useState('')
  const [show, setShow] = useState<'owned' | 'all'>('owned')
  const [sort, setSort] = useState<WalletSort>('game')
  const now = useNow()

  const currencies = useMemo(() => overview?.currencies ?? [], [overview])
  const visible = useMemo(
    () => filterCurrencies(currencies, { query, isOwnedOnly: show === 'owned', sort }),
    [currencies, query, show, sort]
  )
  const ownedCount = currencies.filter((currency) => currency.amount > 0).length
  const highlights = HIGHLIGHT_IDS.flatMap((id) => currencies.find((currency) => currency.id === id) ?? [])

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Wallet</h1>
          <p className="muted">
            {overview
              ? `${ownedCount} of ${currencies.length} currencies owned · updated ${relativeTime(new Date(overview.fetchedAt), now)}`
              : 'Every currency in your account wallet.'}
          </p>
        </div>
        <button type="button" className="btn btn--secondary" onClick={refresh} disabled={isLoading}>
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
          {isLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      {error && (
        <p className="error-text" role="alert">
          Could not load the wallet: {error}
        </p>
      )}

      {highlights.length > 0 && (
        <section className="wallet-highlights" aria-label="Main balances">
          {highlights.map((currency) => (
            <div key={currency.id} className="card wallet-highlight">
              <img src={currency.icon} alt="" width={28} height={28} />
              <div>
                <div className="faint small">{currency.name}</div>
                <div className="wallet-highlight-amount">{formatAmount(currency)}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="wallet-toolbar">
        <div className="search-field wallet-search">
          <Search size={16} strokeWidth={2} aria-hidden="true" />
          <label htmlFor="wallet-search" className="visually-hidden">
            Filter currencies
          </label>
          <input
            id="wallet-search"
            type="search"
            placeholder="Filter currencies…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <SegmentedControl label="Show" options={SHOW_OPTIONS} value={show} onChange={setShow} size="small" />
        <SegmentedControl label="Sort by" options={SORT_OPTIONS} value={sort} onChange={setSort} size="small" />
      </div>

      {!overview && isLoading ? (
        <div className="currency-grid" aria-busy="true">
          <Skeleton count={12} height={84} />
        </div>
      ) : visible.length === 0 ? (
        <p className="muted">{query ? `No currency matching “${query.trim()}”.` : 'No currencies to show.'}</p>
      ) : (
        <ul className="currency-grid">
          {visible.map((currency) => (
            <CurrencyCard key={currency.id} currency={currency} />
          ))}
        </ul>
      )}
    </div>
  )
}
