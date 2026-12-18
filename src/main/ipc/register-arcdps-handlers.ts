import { z } from 'zod'
import { uploadIdSchema } from '@shared/combat-logs.ts'
import { IPC_CHANNELS } from '@shared/ipc.ts'
import type { ArcdpsService } from '@main/arcdps/arcdps-service.ts'
import type { CombatLogService } from '@main/combat-logs/combat-log-service.ts'
import { createHandlerRegistrar } from '@main/ipc/create-handler-registrar.ts'
import type { SenderValidator } from '@main/ipc/trusted-sender.ts'

/** Generous caps: they only stop a misbehaving renderer from sending huge payloads. */
const MAX_IDS_PER_LIST = 500
const MAX_PATHS_PER_UPLOAD = 500
const MAX_PATH_LENGTH = 4096

const folderKindSchema = z.enum(['gw2', 'logs'])
const speciesIdListSchema = z.array(z.number().int().positive().max(0xffffff)).max(MAX_IDS_PER_LIST)
const MAX_BOSS_NAME_LENGTH = 80
const setBossesInputSchema = z.object({
  userIds: speciesIdListSchema,
  ignoreIds: speciesIdListSchema,
  customBossNames: z.record(z.string().regex(/^\d+$/), z.string().max(MAX_BOSS_NAME_LENGTH))
})
const uploadInputSchema = z.array(z.string().min(1).max(MAX_PATH_LENGTH)).min(1).max(MAX_PATHS_PER_UPLOAD)
const settingsPatchSchema = z.object({ autoUpload: z.boolean().optional(), anonymous: z.boolean().optional() }).strict()

interface ArcdpsHandlerDeps {
  arcdpsService: ArcdpsService
  combatLogService: CombatLogService
  /** Native folder picker; resolves null when cancelled. */
  chooseDirectory: (title: string) => Promise<string | null>
  /** Folder settings move the log folder, so the log list must refresh. */
  onFoldersChanged: () => void
}

const FOLDER_PICKER_TITLES = { gw2: 'Choose your Guild Wars 2 folder', logs: 'Choose your arcdps log folder' } as const

export function registerArcdpsHandlers(
  { arcdpsService, combatLogService, chooseDirectory, onFoldersChanged }: Readonly<ArcdpsHandlerDeps>,
  isTrustedSender: SenderValidator
): void {
  const handle = createHandlerRegistrar(isTrustedSender)

  handle(IPC_CHANNELS.arcdpsStatus, 'arcdps status', () => arcdpsService.getStatus())

  handle(IPC_CHANNELS.arcdpsChooseFolder, 'choose arcdps folder', async (input) => {
    const kind = folderKindSchema.parse(input)
    const dir = await chooseDirectory(FOLDER_PICKER_TITLES[kind])
    if (dir === null) return arcdpsService.getStatus()
    const status = await arcdpsService.setFolder(kind, dir)
    onFoldersChanged()
    return status
  })

  handle(IPC_CHANNELS.arcdpsResetFolder, 'reset arcdps folder', async (input) => {
    const status = await arcdpsService.setFolder(folderKindSchema.parse(input), null)
    onFoldersChanged()
    return status
  })

  handle(IPC_CHANNELS.arcdpsSetLogging, 'set arcdps logging', (input) =>
    arcdpsService.setLoggingEnabled(z.boolean().parse(input))
  )

  handle(IPC_CHANNELS.arcdpsSetBosses, 'set arcdps bosses', (input) =>
    arcdpsService.setCapturedBosses(setBossesInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.combatLogsList, 'combat logs list', () => combatLogService.list())

  handle(IPC_CHANNELS.combatLogsUpload, 'combat logs upload', (input) =>
    combatLogService.upload(uploadInputSchema.parse(input))
  )

  handle(IPC_CHANNELS.combatLogsReport, 'combat log report', (input) =>
    combatLogService.getReport(uploadIdSchema.parse(input))
  )

  handle(IPC_CHANNELS.combatLogsSetSettings, 'combat log settings', (input) =>
    combatLogService.setSettings(settingsPatchSchema.parse(input))
  )
}
