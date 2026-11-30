import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { z } from 'zod'
import { logger } from '@main/logger.ts'

export type SaveFn<T> = (next: T) => Promise<void>

export interface JsonFileStore<T> {
  /**
   * Runs `task` with the latest value, one task at a time in call order. `save` writes the
   * new value through a temp file + rename so a crash never truncates the file.
   */
  exclusive: <R>(task: (current: T, save: SaveFn<T>) => Promise<R>) => Promise<R>
}

interface JsonFileStoreOptions<T> {
  filePath: string
  schema: z.ZodType<T>
  emptyValue: T
  /** Human-readable name used in log messages, e.g. "Account store". */
  label: string
}

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

/** Runs async tasks one at a time, in call order. */
function createSerialQueue(): <T>(task: () => Promise<T>) => Promise<T> {
  let tail: Promise<unknown> = Promise.resolve()
  return (task) => {
    const run = tail.then(task, task)
    tail = run.catch(() => undefined)
    return run
  }
}

export function createJsonFileStore<T>({
  filePath,
  schema,
  emptyValue,
  label
}: Readonly<JsonFileStoreOptions<T>>): JsonFileStore<T> {
  const serialize = createSerialQueue()
  let cache: T | null = null

  async function quarantineCorruptFile(error: unknown): Promise<void> {
    const backupPath = `${filePath}.corrupt-${Date.now()}`
    logger.warn(`${label} is unreadable; moved it to ${backupPath} and starting empty`, error)
    await rename(filePath, backupPath)
  }

  async function load(): Promise<T> {
    if (cache !== null) return cache
    let raw: string
    try {
      raw = await readFile(filePath, 'utf8')
    } catch (error) {
      if (!isMissingFileError(error)) throw error
      cache = emptyValue
      return cache
    }

    try {
      cache = schema.parse(JSON.parse(raw))
    } catch (error) {
      await quarantineCorruptFile(error)
      cache = emptyValue
    }
    return cache
  }

  async function persist(next: T): Promise<void> {
    const tempPath = `${filePath}.${randomUUID()}.tmp`
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(tempPath, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 })
    await rename(tempPath, filePath)
    cache = next
  }

  return {
    exclusive: (task) => serialize(async () => task(await load(), persist))
  }
}
