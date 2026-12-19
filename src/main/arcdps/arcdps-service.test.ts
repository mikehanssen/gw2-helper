import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFileArcdpsSettingsRepository } from '@main/arcdps/arcdps-settings-repository.ts'
import { ArcdpsError, createArcdpsService } from '@main/arcdps/arcdps-service.ts'
import { createTempDirectory, removeTempDirectory } from '@main/test-fixtures.ts'

const INI = 'boss_encounter_saving=1\nboss_encounter_path=\n;boss_encounter_ids_user=\n'

describe('createArcdpsService', () => {
  let directory: string
  let gw2Dir: string
  let iniPath: string
  let isRunning: boolean

  async function makeGw2Dir(dir: string, files: Readonly<Record<string, string>>): Promise<void> {
    for (const [relative, content] of Object.entries(files)) {
      await mkdir(join(dir, relative, '..'), { recursive: true })
      await writeFile(join(dir, relative), content)
    }
  }

  function buildService(locate: string | null = gw2Dir) {
    return createArcdpsService({
      settings: createFileArcdpsSettingsRepository(join(directory, 'arcdps-settings.json')),
      locateGw2Dir: async () => locate,
      isGameRunning: async () => isRunning,
      documentsDir: join(directory, 'Documents')
    })
  }

  beforeEach(async () => {
    directory = await createTempDirectory()
    gw2Dir = join(directory, 'Guild Wars 2')
    iniPath = join(gw2Dir, 'addons', 'arcdps', 'arcdps.ini')
    isRunning = false
    await makeGw2Dir(gw2Dir, { 'Gw2-64.exe': '', 'd3d11.dll': '', 'addons/arcdps/arcdps.ini': INI })
  })

  afterEach(async () => {
    await removeTempDirectory(directory)
  })

  it('test_getStatus_autoDetectedInstall_reportsArcdpsAndDefaultLogDir', async () => {
    await expect(buildService().getStatus()).resolves.toEqual({
      gw2Dir,
      gw2DirSource: 'auto',
      isArcdpsInstalled: true,
      hasConfig: true,
      isGameRunning: false,
      logging: {
        isEnabled: true,
        logDir: join(directory, 'Documents', 'Guild Wars 2', 'addons', 'arcdps', 'arcdps.cbtlogs'),
        logDirSource: 'default'
      },
      userIds: [],
      ignoreIds: [],
      customBossNames: {}
    })
  })

  it('test_getStatus_nothingFound_returnsEmptyStatus', async () => {
    const status = await buildService(null).getStatus()

    expect(status).toMatchObject({ gw2Dir: null, gw2DirSource: null, isArcdpsInstalled: false, hasConfig: false })
    expect(status.logging.logDir).toBeNull()
  })

  it('test_setFolder_gw2DirWithoutExecutable_rejected', async () => {
    await expect(buildService().setFolder('gw2', directory)).rejects.toBeInstanceOf(ArcdpsError)
  })

  it('test_setFolder_userPickedGw2Dir_winsOverAutoDetect', async () => {
    const other = join(directory, 'Other GW2')
    await makeGw2Dir(other, { 'Gw2-64.exe': '' })

    const status = await buildService().setFolder('gw2', other)

    expect(status).toMatchObject({ gw2Dir: other, gw2DirSource: 'user', isArcdpsInstalled: false, hasConfig: false })
  })

  it('test_setFolder_logOverride_usedAsLogDir', async () => {
    const status = await buildService().setFolder('logs', join(directory, 'logs'))

    expect(status.logging).toMatchObject({ logDir: join(directory, 'logs'), logDirSource: 'override' })
  })

  it('test_setLoggingEnabled_writesIniAndKeepsBackup', async () => {
    const status = await buildService().setLoggingEnabled(false)

    expect(status.logging.isEnabled).toBe(false)
    await expect(readFile(iniPath, 'utf8')).resolves.toBe(INI.replace('saving=1', 'saving=0'))
    await expect(readFile(`${iniPath}.bak`, 'utf8')).resolves.toBe(INI)
  })

  it('test_patches_secondEdit_keepsOriginalBackupAndSerializesWrites', async () => {
    const service = buildService()

    await Promise.all([
      service.setLoggingEnabled(false),
      service.setCapturedBosses({ userIds: [15884], ignoreIds: [], customBossNames: {} })
    ])

    const ini = await readFile(iniPath, 'utf8')
    expect(ini).toContain('boss_encounter_saving=0')
    expect(ini).toContain('boss_encounter_ids_user=0x3E0C')
    await expect(readFile(`${iniPath}.gw-helper-original`, 'utf8')).resolves.toBe(INI)
  })

  it('test_setLoggingEnabled_nonUtf8Bytes_preserved', async () => {
    await writeFile(iniPath, Buffer.concat([Buffer.from('name=caf'), Buffer.from([0xe9]), Buffer.from('\nboss_encounter_saving=1\n')]))

    await buildService().setLoggingEnabled(false)

    const bytes = await readFile(iniPath)
    expect(bytes.includes(Buffer.from([0x66, 0xe9]))).toBe(true)
  })

  it('test_setCapturedBosses_writesBothLists', async () => {
    const status = await buildService().setCapturedBosses({
      userIds: [15884, 12345],
      ignoreIds: [15438],
      customBossNames: { '12345': 'Practice target', '999': 'No longer listed' }
    })

    expect(status).toMatchObject({
      userIds: [12345, 15884],
      ignoreIds: [15438],
      customBossNames: { '12345': 'Practice target' }
    })
    await expect(buildService().getStatus()).resolves.toMatchObject({ customBossNames: { '12345': 'Practice target' } })
  })

  it('test_setLoggingEnabled_gameRunning_refusedWithoutWriting', async () => {
    isRunning = true

    await expect(buildService().setLoggingEnabled(false)).rejects.toThrow('Close Guild Wars 2 first')
    await expect(readFile(iniPath, 'utf8')).resolves.toBe(INI)
  })

  it('test_setLoggingEnabled_missingIni_refused', async () => {
    await rm(iniPath)

    await expect(buildService().setLoggingEnabled(true)).rejects.toThrow('has not created its settings file')
  })
})
