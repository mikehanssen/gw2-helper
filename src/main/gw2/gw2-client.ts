import { z } from 'zod'

const GW2_API_BASE_URL = 'https://api.guildwars2.com/v2'
const REQUEST_TIMEOUT_MS = 10_000
const SCHEMA_VERSION = 'latest'

const tokenInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  permissions: z.array(z.string())
})

const accountSchema = z.object({
  id: z.string(),
  name: z.string(),
  world: z.number().int(),
  access: z.array(z.string()),
  created: z.string()
})

const errorBodySchema = z.object({ text: z.string() })

export type TokenInfo = z.infer<typeof tokenInfoSchema>
export type Gw2Account = z.infer<typeof accountSchema>

export class Gw2ApiError extends Error {
  constructor(
    message: string,
    /** HTTP status when the message came from the API; null when the message is our own. */
    readonly status: number | null
  ) {
    super(message)
    this.name = 'Gw2ApiError'
  }
}

export interface Gw2Client {
  getTokenInfo: (apiKey: string) => Promise<TokenInfo>
  getAccount: (apiKey: string) => Promise<Gw2Account>
}

async function readErrorText(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null)
  const parsed = errorBodySchema.safeParse(body)
  return parsed.success ? parsed.data.text : response.statusText
}

async function authorizedGet<T>(
  fetchImpl: typeof fetch,
  path: string,
  apiKey: string,
  schema: z.ZodType<T>
): Promise<T> {
  let response: Response
  try {
    response = await fetchImpl(`${GW2_API_BASE_URL}${path}`, {
      headers: { Authorization: `Bearer ${apiKey}`, 'X-Schema-Version': SCHEMA_VERSION },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    })
  } catch {
    throw new Gw2ApiError('Could not reach the Guild Wars 2 API. Check your connection.', null)
  }

  if (!response.ok) {
    throw new Gw2ApiError(await readErrorText(response), response.status)
  }

  const body: unknown = await response.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw new Gw2ApiError(`Unexpected response from the Guild Wars 2 API (${path}).`, null)
  }
  return parsed.data
}

export function createGw2Client(fetchImpl: typeof fetch = fetch): Gw2Client {
  return {
    getTokenInfo: (apiKey) => authorizedGet(fetchImpl, '/tokeninfo', apiKey, tokenInfoSchema),
    getAccount: (apiKey) => authorizedGet(fetchImpl, '/account', apiKey, accountSchema)
  }
}
