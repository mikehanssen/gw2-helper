interface RetryOptions {
  attempts: number
  delayMs: number
  shouldRetry: (error: unknown) => boolean
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** Runs `task` until it succeeds, waiting a little longer after each retryable failure. */
export async function withRetry<T>(
  task: () => Promise<T>,
  { attempts, delayMs, shouldRetry, sleep = defaultSleep }: Readonly<RetryOptions>
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await task()
    } catch (error) {
      if (attempt >= attempts || !shouldRetry(error)) throw error
      await sleep(delayMs * attempt)
    }
  }
}
