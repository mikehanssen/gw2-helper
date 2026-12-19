import type { AccountService } from '@main/accounts/account-service.ts'
import { AccountError, ACCOUNT_NOT_FOUND_MESSAGE } from '@main/accounts/account-service.ts'

/** Rejects IDs of removed accounts so per-account files never gain orphaned entries. */
export async function assertAccountExists(
  accountService: Pick<AccountService, 'list'>,
  accountId: string
): Promise<void> {
  const accounts = await accountService.list()
  if (!accounts.some((account) => account.id === accountId)) throw new AccountError(ACCOUNT_NOT_FOUND_MESSAGE)
}
