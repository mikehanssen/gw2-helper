import { useAccountResource } from '@renderer/lib/use-account-resource.ts'
import type { AccountResourceFetcher, AccountResourceState } from '@renderer/lib/use-account-resource.ts'
import type { WeeklyRaids } from '@shared/raids.ts'

export type WeeklyRaidsState = AccountResourceState<WeeklyRaids>

const fetchWeekly: AccountResourceFetcher<WeeklyRaids> = (input) => window.gwHelper.raids.getWeekly(input)

export function useWeeklyRaids(accountId: string, isEnabled: boolean): WeeklyRaidsState {
  return useAccountResource(accountId, isEnabled, fetchWeekly)
}
