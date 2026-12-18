/**
 * Species IDs arcdps can log, with human-readable names. Seeded from dps.report's list
 * (https://dps.report/docs/bossIds.txt), which mirrors Elite Insights' ArcDPSEnums.
 */

export type BossCategory = 'raid' | 'strike' | 'fractal' | 'golem' | 'other'

export interface ArcdpsBoss {
  speciesId: number
  name: string
  /** dps.report's short code, e.g. "vg". */
  shortCode: string
  category: BossCategory
  /** Wing, strike pack or fractal the encounter belongs to. */
  group: string
  /**
   * Assumed to be on arcdps's built-in list. arcdps does not expose that list, so this follows its documented
   * scope (instanced raid, strike and fractal CM bosses plus golems).
   */
  isArcdpsDefault: boolean
}

export const BOSS_CATEGORY_LABELS: Readonly<Record<BossCategory, string>> = {
  raid: 'Raids',
  strike: 'Strike missions',
  fractal: 'Fractals',
  golem: 'Training golems',
  other: 'Open world & other'
}

type BossRow = readonly [speciesId: number, name: string, shortCode: string]

function rows(category: BossCategory, group: string, isArcdpsDefault: boolean, entries: readonly BossRow[]): ArcdpsBoss[] {
  return entries.map(([speciesId, name, shortCode]) => ({ speciesId, name, shortCode, category, group, isArcdpsDefault }))
}

export const ARCDPS_BOSSES: readonly ArcdpsBoss[] = [
  ...rows('raid', 'W1 · Spirit Vale', true, [
    [15438, 'Vale Guardian', 'vg'],
    [15415, 'Spirit Race', 'race'],
    [15429, 'Gorseval the Multifarious', 'gors'],
    [15375, 'Sabetha the Saboteur', 'sab']
  ]),
  ...rows('raid', 'W2 · Salvation Pass', true, [
    [16123, 'Slothasor', 'sloth'],
    [16088, 'Bandit Trio (Berg)', 'trio'],
    [16137, 'Bandit Trio (Zane)', 'trio'],
    [16125, 'Bandit Trio (Narella)', 'trio'],
    [16115, 'Matthias Gabrel', 'matt']
  ]),
  ...rows('raid', 'W3 · Stronghold of the Faithful', true, [
    [16253, 'Siege the Stronghold (McLeod the Silent)', 'esc'],
    [16235, 'Keep Construct', 'kc'],
    [16247, 'Twisted Castle', 'tc'],
    [16246, 'Xera', 'xera']
  ]),
  ...rows('raid', 'W4 · Bastion of the Penitent', true, [
    [17194, 'Cairn the Indomitable', 'cairn'],
    [17172, 'Mursaat Overseer', 'mo'],
    [17188, 'Samarog', 'sam'],
    [17154, 'Deimos', 'dei']
  ]),
  ...rows('raid', 'W5 · Hall of Chains', true, [
    [19767, 'Soulless Horror', 'sh'],
    [19828, 'River of Souls (Desmina)', 'rr'],
    [19691, 'Broken King', 'bk'],
    [19536, 'Eater of Souls', 'se'],
    [19651, 'Eye of Judgment', 'eyes'],
    [19844, 'Eye of Fate', 'eyes'],
    [19450, 'Dhuum', 'dhuum']
  ]),
  ...rows('raid', 'W6 · Mythwright Gambit', true, [
    [43974, 'Conjured Amalgamate', 'ca'],
    [44885, 'Conjured Amalgamate (CM)', 'ca'],
    [21105, 'Twin Largos (Nikare)', 'twins'],
    [21089, 'Twin Largos (Kenut)', 'twins'],
    [20934, 'Qadim', 'qadim']
  ]),
  ...rows('raid', 'W7 · The Key of Ahdashim', true, [
    [22006, 'Cardinal Adina', 'adina'],
    [21964, 'Cardinal Sabir', 'sabir'],
    [22000, 'Qadim the Peerless', 'qpeer']
  ]),
  ...rows('raid', 'W8 · Mount Balrior', true, [
    [26725, 'Greer, the Blightbringer', 'greer'],
    [26774, 'Decima, the Stormsinger', 'deci'],
    [26867, 'Decima, the Stormsinger (CM)', 'deci'],
    [26712, 'Ura, the Steamshrieker', 'ura']
  ]),
  ...rows('raid', "Guardian's Glade", true, [[27124, 'Kela, Seneschal of Waves', 'kela']]),
  ...rows('strike', 'Icebrood Saga', true, [
    [22154, 'Icebrood Construct', 'ice'],
    [22343, 'The Voice and the Claw (Voice)', 'falln'],
    [22481, 'The Voice and the Claw (Claw)', 'falln'],
    [22315, 'The Voice and the Claw', 'falln'],
    [22492, 'Fraenir of Jormag', 'frae'],
    [22436, 'Fraenir of Jormag (Icebrood phase)', 'frae'],
    [22521, 'Boneskinner', 'bone'],
    [22711, 'Whisper of Jormag', 'whisp'],
    [22836, 'Varinia Stormsounder (Cold War)', 'varia']
  ]),
  ...rows('strike', 'End of Dragons', true, [
    [24033, 'Captain Mai Trin', 'trin'],
    [24768, 'Captain Mai Trin (phase 2)', 'trin'],
    [23957, 'Ankka', 'ankka'],
    [24485, 'Minister Li', 'li'],
    [24266, 'Minister Li (CM)', 'li'],
    [43488, 'Harvest Temple (Void Amalgamate)', 'void'],
    [24375, 'Harvest Temple (Dragon Void)', 'void'],
    [1378, 'Harvest Temple (Dragon Void, alt)', 'void'],
    [25413, "Old Lion's Court", 'olc'],
    [25419, "Old Lion's Court (variant 2)", 'olc'],
    [25415, "Old Lion's Court (variant 3)", 'olc'],
    [25414, "Old Lion's Court (variant 4)", 'olc'],
    [25416, "Old Lion's Court (variant 5)", 'olc'],
    [25423, "Old Lion's Court (variant 6)", 'olc']
  ]),
  ...rows('strike', 'Secrets of the Obscure', true, [
    [25705, 'Dagda, Wizard of the Celestial', 'dagda'],
    [25989, 'Cerus, the Glaive of House Nephus', 'cerus']
  ]),
  ...rows('fractal', 'Nightmare', true, [
    [17021, 'MAMA', 'mama'],
    [17028, 'Siax the Corrupted', 'siax'],
    [16948, 'Ensolyss of the Endless Torment', 'enso']
  ]),
  ...rows('fractal', 'Shattered Observatory', true, [
    [17632, 'Skorvald the Shattered', 'skor'],
    [17949, 'Artsariiv', 'arriv'],
    [17759, 'Arkk', 'arkk']
  ]),
  ...rows('fractal', 'Sunqua Peak', true, [[23254, 'Ai, Keeper of the Peak', 'ai']]),
  ...rows('fractal', 'Silent Surf', true, [
    [25572, 'Kanaxai, Scythe of House Aurkus', 'kana'],
    [25577, 'Kanaxai, Scythe of House Aurkus (alt)', 'kana']
  ]),
  ...rows('fractal', 'Lonely Tower', true, [[26231, 'Eparch, the Midnight King', 'eparc']]),
  ...rows('fractal', 'Kinfall', true, [[27010, 'Whispering Shadow', 'ws']]),
  ...rows('fractal', 'Other fractal bosses', false, [
    [19697, 'Mai Trin (Aetherblade)', 'mai'],
    [20682, 'Shadow Minotaur', 'mino'],
    [20742, 'Brood Queen', 'queen'],
    [20497, 'The Voice', 'voice']
  ]),
  ...rows('golem', 'Special Forces Training Area', true, [
    [16199, 'Kitty Golem (16199)', 'golem'],
    [19645, 'Kitty Golem (19645)', 'golem'],
    [19676, 'Kitty Golem (19676)', 'golem'],
    [16178, 'Kitty Golem (16178)', 'golem'],
    [16202, 'Kitty Golem (16202)', 'golem'],
    [16169, 'Kitty Golem (16169)', 'golem'],
    [16177, 'Kitty Golem (16177)', 'golem'],
    [16198, 'Kitty Golem (16198)', 'golem'],
    [16174, 'Kitty Golem (16174)', 'golem'],
    [16176, 'Kitty Golem (16176)', 'golem']
  ]),
  ...rows('other', 'Open world', false, [
    [15884, 'Mordremoth', 'ds'],
    [35552, 'Soo-Won', 'de'],
    [21333, 'Freezie', 'frezi']
  ])
]

const BOSSES_BY_ID: ReadonlyMap<number, ArcdpsBoss> = new Map(ARCDPS_BOSSES.map((boss) => [boss.speciesId, boss]))

export function findBoss(speciesId: number): ArcdpsBoss | null {
  return BOSSES_BY_ID.get(speciesId) ?? null
}

export function bossName(speciesId: number): string {
  return findBoss(speciesId)?.name ?? `Unknown (${speciesId})`
}

export type CaptureState = 'default' | 'added' | 'ignored' | 'off'

export interface BossCaptureRow {
  speciesId: number
  name: string
  shortCode: string | null
  category: BossCategory | null
  group: string
  state: CaptureState
}

/** The ignore list wins over both arcdps's defaults and the user list. */
export function captureState(
  speciesId: number,
  userIds: ReadonlySet<number>,
  ignoreIds: ReadonlySet<number>
): CaptureState {
  if (ignoreIds.has(speciesId)) return 'ignored'
  if (userIds.has(speciesId)) return 'added'
  return findBoss(speciesId)?.isArcdpsDefault ? 'default' : 'off'
}

export function isCaptured(state: CaptureState): boolean {
  return state === 'default' || state === 'added'
}

/** Every catalog boss plus any custom IDs from the ini that the catalog does not know. */
export function buildCaptureRows(
  userIds: readonly number[],
  ignoreIds: readonly number[],
  customNames: Readonly<Record<string, string>> = {}
): BossCaptureRow[] {
  const users = new Set(userIds)
  const ignored = new Set(ignoreIds)
  const known = ARCDPS_BOSSES.map((boss) => ({
    speciesId: boss.speciesId,
    name: boss.name,
    shortCode: boss.shortCode,
    category: boss.category,
    group: boss.group,
    state: captureState(boss.speciesId, users, ignored)
  }))
  const custom = [...new Set([...userIds, ...ignoreIds])]
    .filter((id) => !BOSSES_BY_ID.has(id))
    .sort((a, b) => a - b)
    .map((speciesId) => ({
      speciesId,
      name: customNames[String(speciesId)] ?? bossName(speciesId),
      shortCode: null,
      category: null,
      group: 'Custom IDs',
      state: captureState(speciesId, users, ignored)
    }))
  return [...known, ...custom]
}

/**
 * The ini lists that make `speciesId` captured (or not) with as few entries as possible: defaults are
 * only ignored when turned off, and other bosses are only added when turned on.
 */
export function setCaptured(
  lists: Readonly<{ userIds: readonly number[]; ignoreIds: readonly number[] }>,
  speciesId: number,
  isOn: boolean
): { userIds: number[]; ignoreIds: number[] } {
  const isDefault = findBoss(speciesId)?.isArcdpsDefault ?? false
  const userIds = lists.userIds.filter((id) => id !== speciesId)
  const ignoreIds = lists.ignoreIds.filter((id) => id !== speciesId)
  if (isOn && !isDefault) userIds.push(speciesId)
  if (!isOn && isDefault) ignoreIds.push(speciesId)
  return { userIds, ignoreIds }
}
