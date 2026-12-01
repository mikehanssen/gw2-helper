import { ResourceSectionHead } from '@renderer/components/dashboard/resource-section-head.tsx'
import { WizardsVaultCard } from '@renderer/components/dashboard/wizards-vault-card.tsx'
import { useNow } from '@renderer/lib/use-now.ts'
import type { WizardsVaultState } from '@renderer/components/dashboard/use-wizards-vault.ts'
import type { WizardsVaultPeriodId } from '@shared/wizards-vault.ts'

interface WizardsVaultSectionProps {
  periods: readonly WizardsVaultPeriodId[]
  state: WizardsVaultState
}

export function WizardsVaultSection({ periods, state }: Readonly<WizardsVaultSectionProps>) {
  const { data: overview, isLoading, error, refresh } = state
  const now = useNow()

  return (
    <section aria-labelledby="wizards-vault-title">
      <ResourceSectionHead
        titleId="wizards-vault-title"
        title="Wizard's Vault"
        fetchedAt={overview?.fetchedAt ?? null}
        isLoading={isLoading}
        onRefresh={refresh}
        now={now}
      />
      {error && (
        <p className="error-text resource-error" role="alert">
          Could not load the Wizard&apos;s Vault: {error}
        </p>
      )}
      {/* Without any data, a failed load shows only the error, not skeletons that never resolve. */}
      {(overview || !error) && (
        <div className="wv-grid">
          {periods.map((periodId) => (
            <WizardsVaultCard key={periodId} periodId={periodId} period={overview?.[periodId] ?? null} now={now} />
          ))}
        </div>
      )}
    </section>
  )
}
