import { describe, expect, it } from 'vitest'
import type { UpdateState, UpdateStatus } from '@shared/updates.ts'
import { updatePillLabel, updateStatusLabel } from '@renderer/updates/update-label.ts'

function state(status: UpdateStatus, canAutoInstall = true): UpdateState {
  return { ...status, currentVersion: '1.0.0', lastCheckedAt: null, includePrereleases: false, canAutoInstall }
}

const AVAILABLE: UpdateStatus = {
  status: 'available',
  version: '1.1.0',
  releaseUrl: 'https://github.com/mikehanssen/gw2-helper/releases/tag/v1.1.0',
  downloadUrl: null
}

describe('updateStatusLabel', () => {
  it('test_label_available_explainsManualInstallWhenNotAutomatic', () => {
    expect(updateStatusLabel(state(AVAILABLE, false))).toContain('Download it')
    expect(updateStatusLabel(state(AVAILABLE, true))).toBe('Version 1.1.0 is available.')
  })

  it('test_label_error_showsMessage', () => {
    expect(updateStatusLabel(state({ status: 'error', message: 'Offline' }))).toBe('Offline')
  })
})

describe('updatePillLabel', () => {
  it('test_pill_actionableStates_haveLabels', () => {
    expect(updatePillLabel(state(AVAILABLE))).toBe('v1.1.0 available')
    expect(updatePillLabel(state({ status: 'downloading', version: '1.1.0', percent: 40 }))).toBe(
      'Downloading update 40%'
    )
    expect(updatePillLabel(state({ status: 'ready', version: '1.1.0' }))).toBe('Restart to update')
  })

  it('test_pill_quietStates_areHidden', () => {
    expect(updatePillLabel(state({ status: 'up-to-date' }))).toBeNull()
    expect(updatePillLabel(state({ status: 'error', message: 'x' }))).toBeNull()
  })
})
