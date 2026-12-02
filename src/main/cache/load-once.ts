/** Shares one request between all callers for the app's lifetime; a failed request is forgotten so the next call retries. */
export function loadOnce<T>(load: () => Promise<T>): () => Promise<T> {
  let request: Promise<T> | null = null
  return () => {
    request ??= load().catch((error: unknown) => {
      request = null
      throw error
    })
    return request
  }
}
