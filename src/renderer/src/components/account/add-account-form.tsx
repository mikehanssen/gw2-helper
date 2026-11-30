import { useState } from 'react'
import type { FormEvent } from 'react'
import { ExternalLink } from 'lucide-react'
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
      // The main process checks /v2/tokeninfo and /v2/account before anything is saved.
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
      <label htmlFor="api-key">API key</label>
      <div className="add-account-row">
        <input
          id="api-key"
          className="field-input"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste a key from account.arena.net/applications"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          disabled={isSubmitting}
          aria-invalid={error !== null}
          aria-describedby={error ? 'api-key-error' : 'api-key-hint'}
        />
        <button type="submit" className="btn btn--primary" disabled={isSubmitting || apiKey.trim() === ''}>
          {isSubmitting ? 'Checking…' : 'Check and add'}
        </button>
      </div>
      {error && (
        <p id="api-key-error" className="error-text" role="alert">
          {error}
        </p>
      )}
      <p id="api-key-hint" className="muted small">
        Give the key all permissions. We check it before saving and tell you which features a missing permission turns
        off. Pasting a key for a saved account replaces its key. Keys are encrypted with your OS keychain.
      </p>
      <a href={API_KEY_MANAGEMENT_URL} target="_blank" rel="noreferrer" className="inline-link">
        Create a key on ArenaNet <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
      </a>
    </form>
  )
}
