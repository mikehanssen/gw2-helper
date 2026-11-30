import type { GwHelperApi } from '@shared/ipc.ts'

declare global {
  interface Window {
    gwHelper: GwHelperApi
  }
}
