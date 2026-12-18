import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGameProcessProbe } from '@main/arcdps/game-process.ts'
import { findArcdpsDll, findBottleDocumentsDir, locateGw2Dir, toBottlePath } from '@main/arcdps/gw2-locator.ts'

describe('gw2-locator', () => {
  let homeDir: string

  async function touch(path: string): Promise<void> {
    await mkdir(join(path, '..'), { recursive: true })
    await writeFile(path, '')
  }

  beforeEach(async () => {
    homeDir = await mkdtemp(join(tmpdir(), 'gw-helper-test-'))
  })

  afterEach(async () => {
    await rm(homeDir, { recursive: true, force: true })
  })

  it('test_locateGw2Dir_crossOverBottle_found', async () => {
    const gw2Dir = join(
      homeDir,
      'Library/Application Support/CrossOver/Bottles/GW2/drive_c/Program Files/Guild Wars 2'
    )
    await touch(join(gw2Dir, 'Gw2-64.exe'))

    await expect(locateGw2Dir({ platform: 'darwin', homeDir, env: {} })).resolves.toBe(gw2Dir)
  })

  it('test_locateGw2Dir_windowsProgramFiles_found', async () => {
    const programFiles = join(homeDir, 'Program Files')
    await touch(join(programFiles, 'Guild Wars 2', 'Gw2-64.exe'))

    await expect(
      locateGw2Dir({ platform: 'win32', homeDir, env: { ProgramFiles: programFiles } })
    ).resolves.toBe(join(programFiles, 'Guild Wars 2'))
  })

  it('test_locateGw2Dir_nothingInstalled_returnsNull', async () => {
    await expect(locateGw2Dir({ platform: 'darwin', homeDir, env: {} })).resolves.toBeNull()
    await expect(locateGw2Dir({ platform: 'linux', homeDir, env: {} })).resolves.toBeNull()
  })

  it('test_findArcdpsDll_dxgiRename_found', async () => {
    await touch(join(homeDir, 'dxgi.dll'))

    await expect(findArcdpsDll(homeDir)).resolves.toBe(join(homeDir, 'dxgi.dll'))
  })

  it('test_findBottleDocumentsDir_picksUserWithGw2Folder', async () => {
    const usersDir = join(homeDir, 'Bottle/drive_c/users')
    await mkdir(join(usersDir, 'Public'), { recursive: true })
    await mkdir(join(usersDir, 'crossover/Documents/Guild Wars 2'), { recursive: true })

    await expect(findBottleDocumentsDir(join(homeDir, 'Bottle/drive_c/Program Files/Guild Wars 2'))).resolves.toBe(
      join(usersDir, 'crossover', 'Documents')
    )
  })

  it('test_findBottleDocumentsDir_notInBottle_returnsNull', async () => {
    await expect(findBottleDocumentsDir('C:\\Program Files\\Guild Wars 2')).resolves.toBeNull()
  })
})

describe('toBottlePath', () => {
  const gw2Dir = '/Users/test-user/Bottles/GW2/drive_c/Program Files/Guild Wars 2'

  it('test_toBottlePath_windowsPath_mappedToBottleDrive', () => {
    expect(toBottlePath(gw2Dir, 'D:\\logs\\arcdps')).toBe('/Users/test-user/Bottles/GW2/drive_d/logs/arcdps')
  })

  it('test_toBottlePath_notInBottleOrNotWindows_returnsNull', () => {
    expect(toBottlePath('/Applications/GW2', 'C:\\logs')).toBeNull()
    expect(toBottlePath(gw2Dir, '/already/posix')).toBeNull()
  })
})

describe('createGameProcessProbe', () => {
  it('test_probe_windowsTasklistListsGame_running', async () => {
    const run = vi.fn(async () => ({ stdout: 'Gw2-64.exe   1234 Console   1  900,000 K' }))

    await expect(createGameProcessProbe('win32', run)()).resolves.toBe(true)
    expect(run).toHaveBeenCalledWith('tasklist', ['/FI', 'IMAGENAME eq Gw2-64.exe', '/NH'])
  })

  it('test_probe_pgrepNoMatch_notRunning', async () => {
    const run = vi.fn(async () => {
      throw Object.assign(new Error('exit 1'), { code: 1 })
    })

    await expect(createGameProcessProbe('darwin', run)()).resolves.toBe(false)
  })
})
