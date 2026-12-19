import type { z } from 'zod'
import type { AccountService } from '@main/accounts/account-service.ts'
import { assertAccountExists } from '@main/ipc/assert-account-exists.ts'
import type { HandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import { accountIdInputSchema, accountReadInputSchema } from '@main/ipc/input-schemas.ts'

/** A cached account read: input is `{ accountId, force }`. */
export function handleAccountRead(
  handle: HandlerRegistrar,
  channel: string,
  operation: string,
  read: (accountId: string, options: { force: boolean }) => Promise<unknown>
): void {
  handle(channel, operation, (input) => {
    const { accountId, force } = accountReadInputSchema.parse(input)
    return read(accountId, { force })
  })
}

/** An account read whose input is just the account ID. */
export function handleAccountId(
  handle: HandlerRegistrar,
  channel: string,
  operation: string,
  read: (accountId: string) => Promise<unknown>
): void {
  handle(channel, operation, (input) => read(accountIdInputSchema.parse(input)))
}

/** Parses the input, then rejects removed accounts before `write` runs, so per-account files never gain orphans. */
export function handleAccountWrite<T extends string | { accountId: string }>(
  handle: HandlerRegistrar,
  accountService: Pick<AccountService, 'list'>,
  channel: string,
  operation: string,
  schema: z.ZodType<T, unknown>,
  write: (input: T) => Promise<unknown>
): void {
  handle(channel, operation, async (input) => {
    const parsed = schema.parse(input)
    await assertAccountExists(accountService, typeof parsed === 'string' ? parsed : parsed.accountId)
    return write(parsed)
  })
}
