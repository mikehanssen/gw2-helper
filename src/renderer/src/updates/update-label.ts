import type { UpdateState } from '@shared/updates.ts'

/** One line describing the update state, for the Settings › Updates tab. */
export function updateStatusLabel(state: UpdateState): string {
  switch (state.status) {
    case 'disabled':
      return 'Updates are disabled in development builds.'
    case 'idle':
      return 'Not checked yet.'
    case 'checking':
      return 'Checking for updates…'
    case 'up-to-date':
      return 'GW Helper is up to date.'
    case 'available':
      return state.canAutoInstall
        ? `Version ${state.version} is available.`
        : `Version ${state.version} is available. Download it and replace the app to update.`
    case 'downloading':
      return `Downloading version ${state.version} (${state.percent}%)…`
    case 'ready':
      return `Version ${state.version} is ready. Restart to update, or it installs when you quit.`
    case 'error':
      return state.message
  }
}

/** Short label for the top-bar pill, or null when there is nothing to act on. */
export function updatePillLabel(state: UpdateState): string | null {
  switch (state.status) {
    case 'available':
      return `v${state.version} available`
    case 'downloading':
      return `Downloading update ${state.percent}%`
    case 'ready':
      return 'Restart to update'
    default:
      return null
  }
}
