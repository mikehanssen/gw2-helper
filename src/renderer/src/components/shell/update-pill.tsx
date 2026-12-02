import { Download, RotateCw } from 'lucide-react'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useUpdates } from '@renderer/updates/update-context.tsx'
import { updatePillLabel } from '@renderer/updates/update-label.ts'

/** Shown only while an update needs attention; everything else lives in Settings › Updates. */
export function UpdatePill() {
  const { state, download, install } = useUpdates()
  const { navigate } = useNavigation()
  const label = state ? updatePillLabel(state) : null
  if (!state || !label) return null

  function onClick() {
    if (state?.status === 'ready') void install()
    else if (state?.status === 'available') void download()
    else navigate({ name: 'settings', tab: 'updates' })
  }

  const Icon = state.status === 'ready' ? RotateCw : Download
  return (
    <button type="button" className="btn btn--accent-outline btn--small update-pill" onClick={onClick}>
      <Icon size={14} strokeWidth={2} aria-hidden="true" />
      {label}
    </button>
  )
}
