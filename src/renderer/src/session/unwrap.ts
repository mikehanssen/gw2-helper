import type { IpcResult } from '@shared/ipc.ts'

export function unwrap<T>(result: IpcResult<T>): T {
  if (!result.success) throw new Error(result.error)
  return result.data
}
