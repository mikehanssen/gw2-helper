import type { IpcMainInvokeEvent } from 'electron'
import { describe, expect, it } from 'vitest'
import { createSenderValidator } from '@main/ipc/trusted-sender.ts'

const INDEX_PATH = '/app/out/renderer/index.html'

function eventFrom(url: string | undefined): IpcMainInvokeEvent {
  return { senderFrame: url === undefined ? null : { url } } as unknown as IpcMainInvokeEvent
}

describe('createSenderValidator', () => {
  const production = createSenderValidator(INDEX_PATH, null)
  const dev = createSenderValidator(INDEX_PATH, 'http://localhost:5173')

  it('test_validate_bundledIndex_isTrusted', () => {
    expect(production(eventFrom('file:///app/out/renderer/index.html'))).toBe(true)
  })

  it.each(['file:///etc/evil.html', 'https://example.com/', 'http://localhost:5173/'])(
    'test_validate_productionOtherUrl_%s_isRejected',
    (url) => {
      expect(production(eventFrom(url))).toBe(false)
    }
  )

  it('test_validate_devServerOrigin_isTrusted', () => {
    expect(dev(eventFrom('http://localhost:5173/'))).toBe(true)
    expect(dev(eventFrom('http://localhost:5174/'))).toBe(false)
  })

  it('test_validate_missingFrame_isRejected', () => {
    expect(production(eventFrom(undefined))).toBe(false)
  })
})
