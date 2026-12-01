import { useAccountResource } from '@renderer/components/dashboard/use-account-resource.ts'
import type { AccountResourceFetcher, AccountResourceState } from '@renderer/components/dashboard/use-account-resource.ts'
import type { DailyFractals } from '@shared/fractals.ts'

export type DailyFractalsState = AccountResourceState<DailyFractals>

const fetchDaily: AccountResourceFetcher<DailyFractals> = (input) => window.gwHelper.fractals.getDaily(input)

export function useDailyFractals(accountId: string, isEnabled: boolean): DailyFractalsState {
  return useAccountResource(accountId, isEnabled, fetchDaily)
}
