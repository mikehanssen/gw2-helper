import { Check, Copy } from 'lucide-react'
import { useCopyToClipboard } from '@renderer/lib/use-copy-to-clipboard.ts'

interface CopyButtonProps {
  text: string
  label?: string
  /** Accessible name when the visible label alone is ambiguous, e.g. several copy buttons in a list. */
  ariaLabel?: string
}

/** Copies `text` to the clipboard and briefly confirms it. */
export function CopyButton({ text, label = 'Copy', ariaLabel }: Readonly<CopyButtonProps>) {
  const { copyState, copy } = useCopyToClipboard()

  return (
    <button type="button" className="btn btn--secondary btn--small" onClick={() => copy(text)} aria-label={ariaLabel}>
      {copyState === 'copied' ? (
        <Check size={14} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Copy size={14} strokeWidth={2} aria-hidden="true" />
      )}
      {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : label}
    </button>
  )
}
