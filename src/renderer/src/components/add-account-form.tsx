import { useState } from 'react'
import type { FormEvent } from 'react'
import { useSession } from '@renderer/session/session-context.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import type { AccountSummary } from '@shared/account.ts'

const API_KEY_MANAGEMENT_URL = 'https://account.arena.net/applications'

interface AddAccountFormProps {
  /** Awaited before the form resets, so its errors are shown in the form. */
  onAdded?: (account: AccountSummary) => void | Promise<void>
}

export function AddAccountForm({ onAdded }: Readonly<AddAccountFormProps>) {
  const { addAccount } = useSession()
  const [apiKey, setApiKey] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      const account = await addAccount(apiKey)
      await onAdded?.(account)
      setApiKey('')
    } catch (submitError) {
      setError(toErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="add-account-form" onSubmit={handleSubmit}>
      <label htmlFor="api-key">Full access API key</label>
      <input
        id="api-key"
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXXXXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
        value={apiKey}
        onChange={(event) => setApiKey(event.target.value)}
        disabled={isSubmitting}
      />
      <p className="hint">
        Create a key with <strong>all permissions</strong> at{' '}
        <a href={API_KEY_MANAGEMENT_URL} target="_blank" rel="noreferrer">
          account.arena.net/applications
        </a>
        . Keys are encrypted with your operating system&apos;s keychain.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button button--primary" disabled={isSubmitting || apiKey.trim() === ''}>
        {isSubmitting ? 'Verifying…' : 'Add account'}
      </button>
    </form>
  )
}
