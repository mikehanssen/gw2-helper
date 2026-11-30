import { useState } from 'react'
import { ConfirmDialog } from '@renderer/components/ui/confirm-dialog.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import type { AccountSummary } from '@shared/account.ts'

interface RemoveAccountButtonProps {
  account: AccountSummary
  onError: (message: string) => void
}

/** The only destructive action in the app, and the only place `--danger` is used. */
export function RemoveAccountButton({ account, onError }: Readonly<RemoveAccountButtonProps>) {
  const { removeAccount } = useSession()
  const [isConfirming, setIsConfirming] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)

  async function handleConfirm() {
    setIsConfirming(false)
    setIsRemoving(true)
    try {
      await removeAccount(account.id)
    } catch (caught) {
      onError(toErrorMessage(caught))
      setIsRemoving(false)
    }
  }

  return (
    <>
      <button type="button" className="btn btn--danger-text" disabled={isRemoving} onClick={() => setIsConfirming(true)}>
        {isRemoving ? 'Removing…' : 'Remove account'}
      </button>
      <ConfirmDialog
        isOpen={isConfirming}
        title={`Remove ${account.name}?`}
        message="Its API key is deleted from your keychain, along with this account's tracker progress and history."
        confirmLabel="Remove account"
        onConfirm={() => void handleConfirm()}
        onCancel={() => setIsConfirming(false)}
      />
    </>
  )
}
