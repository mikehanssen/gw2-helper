import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher, AccountResourceState } from '@renderer/lib/use-account-resource.ts'
import type { ProvisionerTokens } from '@shared/provisioner-tokens.ts'

export type ProvisionerTokensState = AccountResourceState<ProvisionerTokens>

// Prices are the same for every account; the account only gates loading like the other widgets.
const fetchTokens: AccountResourceFetcher<ProvisionerTokens> = ({ force }) => window.gwHelper.provisioner.getTokens({ force })

export function useProvisionerTokens(accountId: string, isEnabled: boolean): ProvisionerTokensState {
  return useAccountResource(accountId, isEnabled, fetchTokens)
}
