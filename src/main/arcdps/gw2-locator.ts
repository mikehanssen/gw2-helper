import { access, readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'

export const GW2_EXECUTABLE = 'Gw2-64.exe'
const GW2_FOLDER = 'Guild Wars 2'
/** arcdps proper, its dxgi rename, and the add-on loader layout. */
const ARCDPS_DLL_PATHS: readonly string[] = [
  'd3d11.dll',
  'dxgi.dll',
  join('addons', 'arcdps', 'gw2addon_arcdps.dll'),
  join('bin64', 'd3d9.dll')
]
const PROGRAM_FILES_FOLDERS: readonly string[] = ['Program Files', 'Program Files (x86)']
/** Wine wrappers on macOS keep one Windows drive per bottle. */
const MAC_BOTTLE_ROOTS: readonly string[] = [
  join('Library', 'Application Support', 'CrossOver', 'Bottles'),
  join('Library', 'Containers', 'com.isaacmarovitz.Whisky', 'Bottles')
]

export interface LocatorEnvironment {
  platform: NodeJS.Platform
  homeDir: string
  env: Readonly<Record<string, string | undefined>>
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function listDirectories(path: string): Promise<string[]> {
  try {
    const entries = await readdir(path, { withFileTypes: true })
    return entries.filter((entry) => entry.isDirectory()).map((entry) => join(path, entry.name))
  } catch {
    return []
  }
}

export function isGw2Dir(dir: string): Promise<boolean> {
  return exists(join(dir, GW2_EXECUTABLE))
}

export async function findArcdpsDll(gw2Dir: string): Promise<string | null> {
  for (const relative of ARCDPS_DLL_PATHS) {
    const candidate = join(gw2Dir, relative)
    if (await exists(candidate)) return candidate
  }
  return null
}

function windowsCandidates(env: LocatorEnvironment['env']): string[] {
  const programFiles = [env['ProgramFiles'], env['ProgramFiles(x86)']].filter((dir): dir is string => Boolean(dir))
  const systemDrive = env['SystemDrive'] ?? 'C:'
  return [
    ...programFiles.map((dir) => join(dir, GW2_FOLDER)),
    ...programFiles.map((dir) => join(dir, 'Steam', 'steamapps', 'common', GW2_FOLDER)),
    join(`${systemDrive}\\`, GW2_FOLDER)
  ]
}

async function bottleCandidates(homeDir: string): Promise<string[]> {
  const bottles = (await Promise.all(MAC_BOTTLE_ROOTS.map((root) => listDirectories(join(homeDir, root))))).flat()
  return bottles.flatMap((bottle) => [
    ...PROGRAM_FILES_FOLDERS.map((folder) => join(bottle, 'drive_c', folder, GW2_FOLDER)),
    join(bottle, 'drive_c', 'Program Files (x86)', 'Steam', 'steamapps', 'common', GW2_FOLDER)
  ])
}

export async function candidateGw2Dirs({ platform, homeDir, env }: Readonly<LocatorEnvironment>): Promise<string[]> {
  if (platform === 'win32') return windowsCandidates(env)
  if (platform === 'darwin') return bottleCandidates(homeDir)
  return []
}

/** The first known install location that holds Gw2-64.exe, or null. */
export async function locateGw2Dir(environment: Readonly<LocatorEnvironment>): Promise<string | null> {
  for (const candidate of await candidateGw2Dirs(environment)) {
    if (await isGw2Dir(candidate)) return candidate
  }
  return null
}

const WINDOWS_ABSOLUTE_PATH = /^([A-Za-z]):[\\/](.*)$/

/**
 * Maps a Windows path from arcdps.ini (`D:\\logs`) into the Wine bottle that holds `gw2Dir`
 * (`<bottle>/drive_d/logs`). Returns null when `gw2Dir` is not in a bottle or the path is not Windows-style.
 */
export function toBottlePath(gw2Dir: string, windowsPath: string): string | null {
  const index = gw2Dir.indexOf('/drive_c/')
  const match = windowsPath.match(WINDOWS_ABSOLUTE_PATH)
  if (index === -1 || !match) return null
  const drive = `drive_${(match[1] ?? 'c').toLowerCase()}`
  return join(gw2Dir.slice(0, index), drive, ...(match[2] ?? '').split(/[\\/]+/).filter(Boolean))
}

/**
 * Wine keeps Documents inside the bottle (`drive_c/users/<name>/Documents`), not in the macOS home.
 * Returns the bottle user's Documents folder when `gw2Dir` sits in a bottle, else null.
 */
export async function findBottleDocumentsDir(gw2Dir: string): Promise<string | null> {
  const index = gw2Dir.indexOf('/drive_c/')
  if (index === -1) return null
  const usersDir = join(gw2Dir.slice(0, index), 'drive_c', 'users')
  const users = (await listDirectories(usersDir)).filter((dir) => basename(dir) !== 'Public')
  for (const user of users) {
    const documents = join(user, 'Documents')
    if (await exists(join(documents, GW2_FOLDER))) return documents
  }
  return users[0] ? join(users[0], 'Documents') : null
}
