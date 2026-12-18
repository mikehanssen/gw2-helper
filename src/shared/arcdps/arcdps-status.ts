export type FolderSource = 'auto' | 'user'
export type LogDirSource = 'override' | 'ini' | 'default'
export type FolderKind = 'gw2' | 'logs'

export interface ArcdpsStatus {
  /** Folder holding Gw2-64.exe; null when none was found or picked. */
  gw2Dir: string | null
  gw2DirSource: FolderSource | null
  isArcdpsInstalled: boolean
  /** arcdps writes its ini on first launch; without it there is nothing to read or edit. */
  hasConfig: boolean
  /** Writes are refused while the game runs: arcdps rewrites its ini on exit. */
  isGameRunning: boolean
  logging: {
    /** Null when the ini does not say (arcdps default applies). */
    isEnabled: boolean | null
    logDir: string | null
    logDirSource: LogDirSource | null
  }
  /** Extra species IDs arcdps logs on top of its defaults. */
  userIds: number[]
  /** Species IDs arcdps never logs; wins over defaults and the user list. */
  ignoreIds: number[]
  /** User labels for IDs the boss catalog does not know, keyed by decimal ID. */
  customBossNames: Record<string, string>
}

export interface CapturedBossLists {
  userIds: readonly number[]
  ignoreIds: readonly number[]
  customBossNames: Readonly<Record<string, string>>
}
