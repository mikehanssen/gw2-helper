import { z } from 'zod'
import { DPS_REPORT_ORIGIN } from '@shared/combat-logs.ts'
import type { DpsReportUpload } from '@shared/combat-logs.ts'

/** dps.report documents that uploads can stall for up to its own 15-minute internal timeout. */
const UPLOAD_TIMEOUT_MS = 15 * 60 * 1000
const REQUEST_TIMEOUT_MS = 60_000
const HTTP_TOO_MANY_REQUESTS = 429
const MS_PER_SECOND = 1000

const uploadResponseSchema = z.object({
  id: z.string(),
  permalink: z.string(),
  error: z.string().nullish(),
  evtc: z.object({ bossId: z.number().int() }).partial().nullish(),
  encounter: z
    .object({
      success: z.boolean().nullish(),
      duration: z.number().nullish(),
      bossId: z.number().int().nullish(),
      boss: z.string().nullish(),
      isCm: z.boolean().nullish()
    })
    .nullish()
})

const userTokenResponseSchema = z.object({ userToken: z.string().min(1) })

export class DpsReportError extends Error {
  /** dps.report answered 429; the caller may wait and retry. */
  readonly isRateLimited: boolean

  constructor(message: string, isRateLimited = false) {
    super(message)
    this.name = 'DpsReportError'
    this.isRateLimited = isRateLimited
  }
}

export interface UploadOptions {
  fileName: string
  /** The log's bytes; the caller reads (and validates) the file, so no path reaches this client. */
  content: Uint8Array<ArrayBuffer>
  userToken: string | null
  anonymous: boolean
}

export interface DpsReportClient {
  upload: (options: Readonly<UploadOptions>) => Promise<DpsReportUpload>
  /** Elite Insights JSON for an upload; untrusted, validated by the caller. */
  getJson: (uploadId: string) => Promise<unknown>
  getUserToken: () => Promise<string>
}

interface DpsReportClientDeps {
  userAgent: string
  fetchImpl?: typeof fetch
  now?: () => Date
}

/**
 * Permalinks may point at a mirror (b.dps.report); they are rebuilt on the main origin so only one
 * origin is ever opened in the browser.
 */
export function toCanonicalPermalink(permalink: string): string {
  const url = new URL(permalink)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new DpsReportError('dps.report returned an invalid link.')
  if (url.hostname !== 'dps.report' && !url.hostname.endsWith('.dps.report')) {
    throw new DpsReportError('dps.report returned an invalid link.')
  }
  return `${DPS_REPORT_ORIGIN}${url.pathname}`
}

async function ensureOk(response: Response): Promise<void> {
  if (response.status === HTTP_TOO_MANY_REQUESTS) {
    throw new DpsReportError('dps.report is limiting uploads right now. Try again in a minute.', true)
  }
  // Upstream error text is untrusted and is not shown.
  if (!response.ok) throw new DpsReportError(`dps.report returned an error (HTTP ${response.status}).`)
}

export function createDpsReportClient({
  userAgent,
  fetchImpl = fetch,
  now = () => new Date()
}: Readonly<DpsReportClientDeps>): DpsReportClient {
  const headers = { 'User-Agent': userAgent, Accept: 'application/json' }

  async function getJsonBody(url: URL, timeoutMs: number, init: RequestInit = {}): Promise<unknown> {
    let response: Response
    try {
      response = await fetchImpl(url, { ...init, headers, signal: AbortSignal.timeout(timeoutMs) })
    } catch {
      throw new DpsReportError('Could not reach dps.report. Check your connection and try again.')
    }
    await ensureOk(response)
    try {
      return await response.json()
    } catch {
      throw new DpsReportError('dps.report returned an unreadable response.')
    }
  }

  return {
    upload: async ({ fileName, content, userToken, anonymous }) => {
      const url = new URL('/uploadContent', DPS_REPORT_ORIGIN)
      url.searchParams.set('json', '1')
      url.searchParams.set('generator', 'ei')
      url.searchParams.set('anonymous', String(anonymous))
      if (userToken) url.searchParams.set('userToken', userToken)

      const form = new FormData()
      form.append('file', new Blob([content]), fileName)
      const parsed = uploadResponseSchema.safeParse(
        await getJsonBody(url, UPLOAD_TIMEOUT_MS, { method: 'POST', body: form })
      )
      if (!parsed.success) throw new DpsReportError('dps.report returned an unexpected response.')
      const body = parsed.data
      if (body.error && !body.permalink) throw new DpsReportError('dps.report could not process this log.')

      const bossId = body.encounter?.bossId ?? body.evtc?.bossId ?? 0
      return {
        id: body.id,
        permalink: toCanonicalPermalink(body.permalink),
        bossName: body.encounter?.boss ?? 'Unknown encounter',
        bossId,
        isCm: body.encounter?.isCm ?? false,
        isSuccess: body.encounter?.success ?? false,
        durationMs: Math.max(0, (body.encounter?.duration ?? 0) * MS_PER_SECOND),
        uploadedAt: now().toISOString()
      }
    },

    getJson: (uploadId) => {
      const url = new URL('/getJson', DPS_REPORT_ORIGIN)
      url.searchParams.set('id', uploadId)
      return getJsonBody(url, REQUEST_TIMEOUT_MS)
    },

    getUserToken: async () => {
      const parsed = userTokenResponseSchema.safeParse(
        await getJsonBody(new URL('/getUserToken', DPS_REPORT_ORIGIN), REQUEST_TIMEOUT_MS)
      )
      if (!parsed.success) throw new DpsReportError('dps.report returned an unexpected response.')
      return parsed.data.userToken
    }
  }
}
