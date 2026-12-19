interface FetchOptions {
  headers: Record<string, string>
  /** Covers the whole response, body included. */
  timeoutMs: number
  /** Thrown when the host cannot be reached (offline, DNS, timeout). */
  networkError: () => Error
}

interface FetchJsonOptions extends FetchOptions {
  /** Thrown for a non-OK status; built from the status only, so upstream error text never reaches the user. */
  statusError: (status: number) => Error
}

/** GETs `url`, mapping network failures to `networkError`. The caller handles the status. */
export async function fetchResponse(
  fetchImpl: typeof fetch,
  url: string,
  { headers, timeoutMs, networkError }: Readonly<FetchOptions>
): Promise<Response> {
  try {
    return await fetchImpl(url, { headers, signal: AbortSignal.timeout(timeoutMs) })
  } catch {
    throw networkError()
  }
}

/** GETs `url` and returns its JSON body, or null when the body is not JSON. */
export async function fetchJson(
  fetchImpl: typeof fetch,
  url: string,
  options: Readonly<FetchJsonOptions>
): Promise<unknown> {
  const response = await fetchResponse(fetchImpl, url, options)
  if (!response.ok) throw options.statusError(response.status)
  return response.json().catch(() => null)
}
