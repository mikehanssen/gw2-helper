/**
 * Line-preserving reader/patcher for arcdps.ini. arcdps owns the file, so only the keys below are ever
 * touched; every other line, comment and the line endings pass through unchanged.
 */

export const LOGGING_KEY = 'boss_encounter_saving'
export const LOG_PATH_KEY = 'boss_encounter_path'
/** Current builds use `boss_encounter_ids_user`; some guides name `boss_encounter_ids2`. The first one found wins. */
export const USER_IDS_KEYS = ['boss_encounter_ids_user', 'boss_encounter_ids2'] as const
export const IGNORE_IDS_KEY = 'boss_encounter_ids_ignore'

/** Species IDs are small positive integers; anything larger is a typo, not an NPC. */
const MAX_SPECIES_ID = 0xffffff
const ID_SEPARATOR = /[\s,;]+/
const HEX_ID = /^0x[0-9a-f]+$/i
const DECIMAL_ID = /^\d+$/

export interface ArcdpsIniSettings {
  /** Null when the key is missing (arcdps then uses its own default). */
  isLoggingEnabled: boolean | null
  /** Custom log folder; null when unset or blank. */
  logPath: string | null
  userIds: number[]
  ignoreIds: number[]
}

export interface ArcdpsIniPatch {
  isLoggingEnabled?: boolean
  userIds?: readonly number[]
  ignoreIds?: readonly number[]
}

interface IniLine {
  key: string
  value: string
  isCommented: boolean
}

function parseLine(line: string): IniLine | null {
  const match = /^\s*([;#]\s*)?([A-Za-z0-9_]+)\s*=(.*)$/.exec(line)
  if (!match) return null
  return { key: (match[2] ?? '').toLowerCase(), value: (match[3] ?? '').trim(), isCommented: match[1] !== undefined }
}

function findValue(lines: readonly string[], key: string): string | null {
  for (const line of lines) {
    const parsed = parseLine(line)
    if (parsed && !parsed.isCommented && parsed.key === key) return parsed.value
  }
  return null
}

function isValidSpeciesId(id: number): boolean {
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_SPECIES_ID
}

/** Accepts hex (`0x3C4E`) and decimal (`15438`) IDs separated by commas, semicolons or whitespace. */
export function parseSpeciesIds(value: string): number[] {
  const ids = value
    .split(ID_SEPARATOR)
    .map((token) => {
      if (HEX_ID.test(token)) return Number.parseInt(token.slice(2), 16)
      if (DECIMAL_ID.test(token)) return Number.parseInt(token, 10)
      return Number.NaN
    })
    .filter(isValidSpeciesId)
  return [...new Set(ids)]
}

/** arcdps writes its own ID lists in upper-case hex, so new lists follow suit. */
export function formatSpeciesIds(ids: readonly number[]): string {
  const unique = [...new Set(ids.filter(isValidSpeciesId))].sort((a, b) => a - b)
  return unique.map((id) => `0x${id.toString(16).toUpperCase()}`).join(',')
}

function splitLines(text: string): { lines: string[]; eol: string } {
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  return { lines: text.split(/\r?\n/), eol }
}

export function parseArcdpsIni(text: string): ArcdpsIniSettings {
  const { lines } = splitLines(text)
  const logging = findValue(lines, LOGGING_KEY)
  const logPath = findValue(lines, LOG_PATH_KEY)
  const userIdsValue = USER_IDS_KEYS.map((key) => findValue(lines, key)).find((value) => value !== null) ?? ''
  return {
    isLoggingEnabled: logging === null ? null : logging !== '0',
    logPath: logPath ? logPath : null,
    userIds: parseSpeciesIds(userIdsValue),
    ignoreIds: parseSpeciesIds(findValue(lines, IGNORE_IDS_KEY) ?? '')
  }
}

/** Index of the line that should hold `key`: the active line, else a commented-out template line. */
function findKeyLine(lines: readonly string[], key: string): number {
  const active = lines.findIndex((line) => {
    const parsed = parseLine(line)
    return parsed !== null && !parsed.isCommented && parsed.key === key
  })
  if (active !== -1) return active
  return lines.findIndex((line) => parseLine(line)?.key === key)
}

/** New keys go after the last `boss_encounter_*` line so they land in arcdps's logging section. */
function insertionIndex(lines: readonly string[]): number {
  let lastBossLine = -1
  lines.forEach((line, index) => {
    if (parseLine(line)?.key.startsWith('boss_encounter_')) lastBossLine = index
  })
  if (lastBossLine !== -1) return lastBossLine + 1
  // Keep a trailing newline at the end of the file.
  return lines.at(-1) === '' ? lines.length - 1 : lines.length
}

function setKey(lines: readonly string[], key: string, value: string): string[] {
  const next = [...lines]
  const index = findKeyLine(next, key)
  if (index === -1) {
    next.splice(insertionIndex(next), 0, `${key}=${value}`)
  } else {
    next[index] = `${key}=${value}`
  }
  return next
}

function hasActiveKey(lines: readonly string[], key: string): boolean {
  return findValue(lines, key) !== null
}

/** An active key wins over a commented-out template of the other spelling. */
function userIdsKey(lines: readonly string[]): string {
  return (
    USER_IDS_KEYS.find((key) => hasActiveKey(lines, key)) ??
    USER_IDS_KEYS.find((key) => findKeyLine(lines, key) !== -1) ??
    USER_IDS_KEYS[0]
  )
}

export function patchArcdpsIni(text: string, patch: Readonly<ArcdpsIniPatch>): string {
  const { lines, eol } = splitLines(text)
  let next = lines
  if (patch.isLoggingEnabled !== undefined) next = setKey(next, LOGGING_KEY, patch.isLoggingEnabled ? '1' : '0')
  if (patch.userIds !== undefined) next = setKey(next, userIdsKey(next), formatSpeciesIds(patch.userIds))
  if (patch.ignoreIds !== undefined) next = setKey(next, IGNORE_IDS_KEY, formatSpeciesIds(patch.ignoreIds))
  return next.join(eol)
}
