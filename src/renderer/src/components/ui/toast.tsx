import { useEffect } from 'react'
import { X } from 'lucide-react'

const TOAST_DURATION_MS = 5_000

interface ToastProps {
  message: string
  onDismiss: () => void
}

/** A short-lived status message in the corner; announced politely and dismissed automatically. */
export function Toast({ message, onDismiss }: Readonly<ToastProps>) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, TOAST_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [message, onDismiss])

  return (
    <div className="toast" role="status">
      <span>{message}</span>
      <button type="button" className="icon-button" aria-label="Dismiss" onClick={onDismiss}>
        <X size={14} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}
