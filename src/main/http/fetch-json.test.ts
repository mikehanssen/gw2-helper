import { describe, expect, it, vi } from 'vitest'
import { fetchJson } from '@main/http/fetch-json.ts'

const OPTIONS = {
  headers: { 'User-Agent': 'test-agent' },
  timeoutMs: 1000,
  networkError: () => new Error('offline'),
  statusError: (status: number) => new Error(`status ${status}`)
}

describe('fetchJson', () => {
  it('returns_the_parsed_body_and_sends_the_headers', async () => {
    const fetchImpl = vi.fn(async () => new Response('{"a":1}', { status: 200 }))
    expect(await fetchJson(fetchImpl, 'https://example.test/x', OPTIONS)).toEqual({ a: 1 })
    expect(fetchImpl).toHaveBeenCalledWith('https://example.test/x', expect.objectContaining({ headers: OPTIONS.headers }))
  })

  it('returns_null_when_the_body_is_not_json', async () => {
    const fetchImpl = vi.fn(async () => new Response('not json', { status: 200 }))
    expect(await fetchJson(fetchImpl, 'https://example.test/x', OPTIONS)).toBeNull()
  })

  it('throws_the_status_error_for_a_non_ok_response', async () => {
    const fetchImpl = vi.fn(async () => new Response('upstream text', { status: 503 }))
    await expect(fetchJson(fetchImpl, 'https://example.test/x', OPTIONS)).rejects.toThrow('status 503')
  })

  it('throws_the_network_error_when_the_request_fails', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(fetchJson(fetchImpl, 'https://example.test/x', OPTIONS)).rejects.toThrow('offline')
  })
})
