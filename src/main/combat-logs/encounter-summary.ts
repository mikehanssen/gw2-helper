import { z } from 'zod'
import { BOON_KEYS } from '@shared/combat-logs.ts'
import type { BoonKey, DpsReportUpload, EncounterPlayer, EncounterSummary } from '@shared/combat-logs.ts'

/** Elite Insights buff IDs. */
const BOON_IDS: Readonly<Record<BoonKey, number>> = {
  might: 740,
  fury: 725,
  quickness: 1187,
  alacrity: 30328,
  protection: 717,
  stability: 1122
}

const MS_PER_SECOND = 1000
const MS_PER_MINUTE = 60 * MS_PER_SECOND
const FULL_FIGHT_PHASE = 0
const EI_TIMESTAMP = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2}:\d{2})$/

const dpsStatSchema = z.object({ dps: z.number().default(0), damage: z.number().default(0) })

/** Only the fields the summary needs; everything else in the multi-MB JSON is ignored. */
const eiPlayerSchema = z.object({
  name: z.string().default(''),
  account: z.string().default(''),
  profession: z.string().default('Unknown'),
  group: z.number().int().default(0),
  notInSquad: z.boolean().default(false),
  isFake: z.boolean().default(false),
  friendlyNPC: z.boolean().default(false),
  dpsAll: z.array(dpsStatSchema).default([]),
  /** Per target, per phase. */
  dpsTargets: z.array(z.array(dpsStatSchema)).default([]),
  defenses: z
    .array(z.object({ downCount: z.number().int().default(0), deadCount: z.number().int().default(0) }))
    .default([]),
  buffUptimes: z
    .array(z.object({ id: z.number().int(), buffData: z.array(z.object({ uptime: z.number().default(0) })).default([]) }))
    .default([])
})

const eiLogSchema = z.object({
  fightName: z.string().default('Unknown encounter'),
  durationMS: z.number().optional(),
  duration: z.string().optional(),
  success: z.boolean().default(false),
  isCM: z.boolean().default(false),
  timeStartStd: z.string().optional(),
  recordedBy: z.string().optional(),
  eliteInsightsVersion: z.string().optional(),
  players: z.array(eiPlayerSchema).default([])
})

type EiPlayer = z.infer<typeof eiPlayerSchema>

export class EncounterSummaryError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EncounterSummaryError'
  }
}

/** Parses EI's "05m 12s 345ms" when `durationMS` is missing (older EI versions). */
export function parseEiDuration(text: string): number {
  const part = (unit: string): number => Number(text.match(new RegExp(`(\\d+)${unit}\\b`))?.[1] ?? 0)
  return part('m') * MS_PER_MINUTE + part('s') * MS_PER_SECOND + part('ms')
}

/** "2026-12-18 20:15:12 +01:00" → ISO, or null when unparseable. */
export function parseEiTimestamp(text: string | undefined): string | null {
  const match = text?.trim().match(EI_TIMESTAMP)
  if (!match) return null
  const date = new Date(`${match[1]}T${match[2]}${match[3]}`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function boonValues(player: EiPlayer): Record<BoonKey, number | null> {
  const uptimes = new Map(player.buffUptimes.map((buff) => [buff.id, buff.buffData[FULL_FIGHT_PHASE]?.uptime ?? null]))
  return Object.fromEntries(BOON_KEYS.map((key) => [key, uptimes.get(BOON_IDS[key]) ?? null])) as Record<
    BoonKey,
    number | null
  >
}

function toPlayer(player: EiPlayer): EncounterPlayer {
  const targetStats = player.dpsTargets.map((phases) => phases[FULL_FIGHT_PHASE])
  const sum = (key: 'dps' | 'damage'): number => targetStats.reduce((total, stat) => total + (stat?.[key] ?? 0), 0)
  const defenses = player.defenses[FULL_FIGHT_PHASE]
  return {
    name: player.name,
    account: player.account,
    profession: player.profession,
    group: player.group,
    targetDps: sum('dps'),
    allDps: player.dpsAll[FULL_FIGHT_PHASE]?.dps ?? 0,
    targetDamage: sum('damage'),
    downs: defenses?.downCount ?? 0,
    deaths: defenses?.deadCount ?? 0,
    boons: boonValues(player)
  }
}

/** Trims dps.report's Elite Insights JSON to what the in-app report shows. */
export function toEncounterSummary(json: unknown, upload: Readonly<DpsReportUpload>): EncounterSummary {
  const parsed = eiLogSchema.safeParse(json)
  if (!parsed.success) throw new EncounterSummaryError('dps.report returned a report this app cannot read.')
  const log = parsed.data
  const players = log.players
    .filter((player) => !player.notInSquad && !player.isFake && !player.friendlyNPC)
    .map(toPlayer)
    .sort((a, b) => b.targetDps - a.targetDps)

  return {
    uploadId: upload.id,
    permalink: upload.permalink,
    bossName: log.fightName,
    isCm: log.isCM,
    isSuccess: log.success,
    durationMs: log.durationMS ?? (log.duration ? parseEiDuration(log.duration) : upload.durationMs),
    startedAt: parseEiTimestamp(log.timeStartStd),
    recordedBy: log.recordedBy ?? null,
    eliteInsightsVersion: log.eliteInsightsVersion ?? null,
    squadDps: players.reduce((total, player) => total + player.targetDps, 0),
    players
  }
}
