import { useState } from 'react'

const COPIED_RESET_MS = 2000

export type CopyState = 'idle' | 'copied' | 'failed'

/** Copies text to the clipboard; `copyState` reports the outcome for a couple of seconds. */
export function useCopyToClipboard(): { copyState: CopyState; copy: (text: string) => void } {
  const [copyState, setCopyState] = useState<CopyState>('idle')

  const copy = (text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => setCopyState('copied'))
      .catch(() => setCopyState('failed'))
      .finally(() => window.setTimeout(() => setCopyState('idle'), COPIED_RESET_MS))
  }

  return { copyState, copy }
}
