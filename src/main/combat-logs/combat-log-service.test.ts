import { mkdir, mkdtemp, realpath, rm, symlink, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DpsReportUpload } from '@shared/combat-logs.ts'
import type { SecretCipher } from '@main/accounts/secret-cipher.ts'
import { createFileArcdpsSettingsRepository } from '@main/arcdps/arcdps-settings-repository.ts'
import { createFileCombatLogRepository } from '@main/combat-logs/combat-log-repository.ts'
import { CombatLogError, createCombatLogService } from '@main/combat-logs/combat-log-service.ts'
import { DpsReportError } from '@main/combat-logs/dps-report-client.ts'
import type { DpsReportClient } from '@main/combat-logs/dps-report-client.ts'
import { isInsideLogDir, scanCombatLogs } from '@main/combat-logs/log-scanner.ts'

const UPLOAD: DpsReportUpload = {
  id: 'abcd_vg',
  permalink: 'https://dps.report/abcd_vg',
  bossName: 'Vale Guardian',
  bossId: 15438,
  isCm: false,
  isSuccess: true,
  durationMs: 300_000,
  uploadedAt: '2026-12-18T20:00:00.000Z'
}

const fakeCipher: SecretCipher = { encrypt: (text) => `enc:${text}`, decrypt: (text) => text.replace(/^enc:/, '') }

describe('combat logs', () => {
  let directory: string
  let logDir: string
  let vgLog: string

  beforeEach(async () => {
    // Real paths: on macOS the temp folder is a symlink (/var → /private/var).
    directory = await realpath(await mkdtemp(join(tmpdir(), 'gw-helper-test-')))
    logDir = join(directory, 'arcdps.cbtlogs')
    vgLog = join(logDir, 'Vale Guardian', '20261218-201512.zevtc')
    await mkdir(join(logDir, 'Vale Guardian'), { recursive: true })
    await writeFile(vgLog, 'EVTC')
    await writeFile(join(logDir, 'Vale Guardian', 'notes.txt'), 'ignored')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  function buildService(clientOverrides: Partial<DpsReportClient> = {}, startedAt = 0) {
    const client: DpsReportClient = {
      upload: vi.fn(async () => UPLOAD),
      getJson: vi.fn(async () => ({ fightName: 'Vale Guardian', durationMS: 1000, players: [] })),
      getUserToken: vi.fn(async () => 'token-123'),
      ...clientOverrides
    }
    const settings = createFileArcdpsSettingsRepository(join(directory, 'arcdps-settings.json'))
    const onChanged = vi.fn()
    const service = createCombatLogService({
      getLogDir: async () => logDir,
      settings,
      repository: createFileCombatLogRepository(join(directory, 'combat-logs.json')),
      client,
      cipher: fakeCipher,
      onChanged,
      sleep: async () => undefined,
      now: () => startedAt
    })
    return { service, client, settings, onChanged }
  }

  /** Uploads run on a background queue; waits until nothing is queued or uploading. */
  async function settled(service: ReturnType<typeof buildService>['service']) {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const list = await service.list()
      if (list.logs.every((log) => log.uploadStatus.status !== 'queued' && log.uploadStatus.status !== 'uploading')) {
        return list
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    throw new Error('uploads did not settle')
  }

  it('test_scanCombatLogs_listsOnlyLogFilesWithBossFolder', async () => {
    const { logs } = await scanCombatLogs(logDir)

    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatchObject({ path: vgLog, bossFolder: 'Vale Guardian', sizeBytes: 4 })
  })

  it('test_scanCombatLogs_missingFolder_isEmpty', async () => {
    await expect(scanCombatLogs(join(directory, 'missing'))).resolves.toEqual({ logs: [], isTruncated: false })
  })

  it('test_isInsideLogDir_rejectsTraversalAndOtherExtensions', () => {
    expect(isInsideLogDir(logDir, vgLog)).toBe(true)
    expect(isInsideLogDir(logDir, join(logDir, '..', 'secret.zevtc'))).toBe(false)
    expect(isInsideLogDir(logDir, join(logDir, 'Vale Guardian', 'notes.txt'))).toBe(false)
  })

  it('test_upload_validLog_uploadsWithTokenAndRecordsHistory', async () => {
    const { service, client, settings } = buildService()

    await service.upload([vgLog])
    const list = await settled(service)

    expect(list.logs[0]?.upload).toEqual(UPLOAD)
    expect(client.upload).toHaveBeenCalledWith({
      fileName: '20261218-201512.zevtc',
      content: expect.any(Uint8Array),
      userToken: 'token-123',
      anonymous: false
    })
    await expect(settings.find()).resolves.toMatchObject({ encryptedUserToken: 'enc:token-123' })
  })

  it('test_upload_alreadyUploaded_notUploadedAgain', async () => {
    const { service, client } = buildService()
    await service.upload([vgLog])
    await settled(service)

    await service.upload([vgLog])
    await settled(service)

    expect(client.upload).toHaveBeenCalledTimes(1)
  })

  it('test_upload_fileOutsideLogDir_rejected', async () => {
    const outside = join(directory, 'secret.zevtc')
    await writeFile(outside, 'x')
    const link = join(logDir, 'link.zevtc')
    await symlink(outside, link)
    const { service } = buildService()

    await expect(service.upload([outside])).rejects.toBeInstanceOf(CombatLogError)
    await expect(service.upload([link])).rejects.toBeInstanceOf(CombatLogError)
  })

  it('test_upload_clientFails_statusIsError', async () => {
    const { service } = buildService({
      upload: vi.fn(async () => {
        throw new Error('boom')
      })
    })

    await service.upload([vgLog])
    const list = await settled(service)

    expect(list.logs[0]?.uploadStatus).toEqual({ status: 'error', message: 'Upload failed. Please try again.' })
  })

  it('test_upload_rateLimitedOnce_retriesAfterBackoff', async () => {
    const upload = vi
      .fn<DpsReportClient['upload']>()
      .mockRejectedValueOnce(new DpsReportError('limited', true))
      .mockResolvedValueOnce(UPLOAD)
    const { service } = buildService({ upload })

    await service.upload([vgLog])
    const list = await settled(service)

    expect(upload).toHaveBeenCalledTimes(2)
    expect(list.logs[0]?.upload).toEqual(UPLOAD)
  })

  it('test_upload_rateLimitedTwice_reportsError', async () => {
    const upload = vi.fn<DpsReportClient['upload']>(async () => {
      throw new DpsReportError('dps.report is limiting uploads right now. Try again in a minute.', true)
    })
    const { service } = buildService({ upload })

    await service.upload([vgLog])
    const list = await settled(service)

    expect(list.logs[0]?.uploadStatus).toMatchObject({ status: 'error', message: expect.stringContaining('limiting') })
  })

  it('test_getReport_fetchesOnceThenServesCache', async () => {
    const { service, client } = buildService()
    await service.upload([vgLog])
    await settled(service)

    await service.getReport(UPLOAD.id)
    const summary = await service.getReport(UPLOAD.id)

    expect(summary).toMatchObject({ uploadId: UPLOAD.id, bossName: 'Vale Guardian', durationMs: 1000 })
    expect(client.getJson).toHaveBeenCalledTimes(1)
  })

  it('test_getReport_unknownId_rejected', async () => {
    await expect(buildService().service.getReport('nope')).rejects.toBeInstanceOf(CombatLogError)
  })

  it('test_handleLogReady_autoUploadOff_doesNotUpload', async () => {
    const { service, client } = buildService()

    await service.handleLogReady(vgLog)

    expect(client.upload).not.toHaveBeenCalled()
  })

  it('test_handleLogReady_logOlderThanAutoUploadStart_notUploaded', async () => {
    const { service, client } = buildService({}, Date.now() + 60_000)
    await service.setSettings({ autoUpload: true })

    await service.handleLogReady(vgLog)

    expect(client.upload).not.toHaveBeenCalled()
  })

  it('test_handleLogReady_autoUploadOn_uploads', async () => {
    const { service, client } = buildService()
    await utimes(vgLog, new Date(), new Date())
    await service.setSettings({ autoUpload: true })

    await service.handleLogReady(vgLog)
    await settled(service)

    expect(client.upload).toHaveBeenCalledTimes(1)
  })
})
