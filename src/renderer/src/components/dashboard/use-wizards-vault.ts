import { useAccountResource } from '@renderer/components/dashboard/use-account-resource.ts'
import type { AccountResourceFetcher, AccountResourceState } from '@renderer/components/dashboard/use-account-resource.ts'
import type { WizardsVaultOverview } from '@shared/wizards-vault.ts'

export type WizardsVaultState = AccountResourceState<WizardsVaultOverview>

const fetchOverview: AccountResourceFetcher<WizardsVaultOverview> = (input) =>
  window.gwHelper.wizardsVault.getOverview(input)

export function useWizardsVault(accountId: string, isEnabled: boolean): WizardsVaultState {
  return useAccountResource(accountId, isEnabled, fetchOverview)
}
