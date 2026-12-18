import { ITEM } from '@shared/legendary/gw2-ids.ts'
import { SIEGE_TURTLE_ITEM } from '@shared/legendary/mounts/mount-ids.ts'
import {
  ENDLESS_SUMMER_ITEM,
  SHARED_ITEM,
  STELLA_RADIANS_ITEM,
  STRIFE_UNENDING_ITEM
} from '@shared/legendary/trinkets/trinket-ids.ts'

/**
 * How a resource's remaining amount turns into time:
 * - weeklyCap: calendar weeks, regardless of playtime (Legendary Insights, Provisioner Tokens)
 * - weeklyBoss: needs one full raid clear per reset (Envoy Armor I drops)
 * - farm: playtime at `unitsPerHour`
 * - tradable: Trading Post gold, converted to playtime via gold per hour
 * - vendorGold: fixed coin price at an NPC vendor (Icy Runestones), converted like tradables
 * - forge: Mystic Clovers, priced by expected Mystic Forge attempts
 */
export type Gate =
  | { kind: 'weeklyCap'; perWeek: number }
  | { kind: 'weeklyBoss' }
  | { kind: 'farm'; unitsPerHour: number }
  | { kind: 'tradable'; itemId: number }
  | { kind: 'vendorGold'; copperPerUnit: number }
  | { kind: 'forge' }

export interface EtaResource {
  id: string
  label: string
  gate: Gate
  /** True when the default rate is a placeholder rather than a verified game limit. */
  isEstimatedDefault: boolean
}

function farm(id: string, label: string, unitsPerHour: number): EtaResource {
  return { id, label, gate: { kind: 'farm', unitsPerHour }, isEstimatedDefault: true }
}

function tradable(id: string, label: string, itemId: number): EtaResource {
  return { id, label, gate: { kind: 'tradable', itemId }, isEstimatedDefault: false }
}

function vendorGold(id: string, label: string, copperPerUnit: number): EtaResource {
  return { id, label, gate: { kind: 'vendorGold', copperPerUnit }, isEstimatedDefault: false }
}

function weeklyCap(id: string, label: string, perWeek: number, isEstimatedDefault: boolean): EtaResource {
  return { id, label, gate: { kind: 'weeklyCap', perWeek }, isEstimatedDefault }
}

/** Icy and Mystic Runestones cost 1 gold each at their vendors. */
const RUNESTONE_COPPER = 10_000
/** Thermocatalytic Reagents: 1,496 copper per 10 at master craftsmen. */
const THERMOCATALYTIC_COPPER = 150
/** Skirmish Claim Tickets from a full week of Diamond pips; placement tickets come on top. */
const WVW_TICKETS_PER_WEEK = 365
/** Magnetite Shards from weekly raid encounter rewards. */
const MAGNETITE_PER_WEEK = 800

/** Resources only the legendary trinkets use. Farm rates are placeholders like the armor ones. */
const TRINKET_RESOURCES: readonly EtaResource[] = [
  weeklyCap('wvw-skirmish-claim-ticket', 'WvW Skirmish Claim Ticket', WVW_TICKETS_PER_WEEK, false),
  weeklyCap('magnetite-shard', 'Magnetite Shard', MAGNETITE_PER_WEEK, false),
  // 110 League Tickets and roughly 400 Ascended Shards per PvP season; per-week values are approximations.
  weeklyCap('pvp-league-ticket', 'PvP League Ticket', 14, true),
  weeklyCap('ascended-shard-of-glory', 'Ascended Shards of Glory', 50, true),
  vendorGold('icy-runestone', 'Icy Runestone', RUNESTONE_COPPER),
  vendorGold('mystic-runestone', 'Mystic Runestone', RUNESTONE_COPPER),
  vendorGold('thermocatalytic-reagent', 'Thermocatalytic Reagent', THERMOCATALYTIC_COPPER),
  tradable('mystic-coin', 'Mystic Coin', ITEM.mysticCoin),
  tradable('shard-of-glory', 'Shard of Glory', SHARED_ITEM.shardOfGlory),
  tradable('memory-of-battle', 'Memory of Battle', SHARED_ITEM.memoryOfBattle),
  tradable('orichalcum-ingot', 'Orichalcum Ingot', SHARED_ITEM.orichalcumIngot),
  tradable('cured-hardened-leather-square', 'Cured Hardened Leather Square', ENDLESS_SUMMER_ITEM.curedHardenedLeatherSquare),
  tradable('charged-lodestone', 'Charged Lodestone', ENDLESS_SUMMER_ITEM.chargedLodestone),
  tradable('pile-of-coarse-sand', 'Pile of Coarse Sand', ENDLESS_SUMMER_ITEM.pileOfCoarseSand),
  tradable('ley-infused-sand', 'Ley-Infused Sand', ENDLESS_SUMMER_ITEM.leyInfusedSand),
  tradable('coral-orb', 'Coral Orb', ENDLESS_SUMMER_ITEM.coralOrb),
  tradable('mithril-ingot', 'Mithril Ingot', STELLA_RADIANS_ITEM.mithrilIngot),
  tradable('elder-wood-plank', 'Elder Wood Plank', STELLA_RADIANS_ITEM.elderWoodPlank),
  tradable('cured-thick-leather-square', 'Cured Thick Leather Square', STELLA_RADIANS_ITEM.curedThickLeatherSquare),
  tradable('bolt-of-silk', 'Bolt of Silk', STELLA_RADIANS_ITEM.boltOfSilk),
  tradable(
    'pile-of-recycled-siege-equipment',
    'Pile of Recycled Siege Equipment',
    STRIFE_UNENDING_ITEM.pileOfRecycledSiegeEquipment
  ),
  farm('unbound-magic', 'Unbound Magic', 1500),
  farm('volatile-magic', 'Volatile Magic', 1500),
  farm('blood-ruby', 'Blood Ruby', 100),
  farm('jade-shard', 'Jade Shard', 100),
  farm('orrian-pearl', 'Orrian Pearl', 100),
  farm('petrified-wood', 'Petrified Wood', 100),
  farm('fresh-winterberry', 'Fresh Winterberry', 100),
  farm('fire-orchid-blossom', 'Fire Orchid Blossom', 100),
  farm('kralkatite-ore', 'Kralkatite Ore', 100),
  farm('difluorite-crystal', 'Difluorite Crystal', 100),
  farm('inscribed-shard', 'Inscribed Shard', 100),
  farm('lump-of-mistonium', 'Lump of Mistonium', 100),
  farm('branded-mass', 'Branded Mass', 100),
  farm('mistborn-mote', 'Mistborn Mote', 100),
  farm('funerary-incense', 'Funerary Incense', 10),
  farm('elegy-mosaic', 'Elegy Mosaic', 40),
  farm('ball-of-dark-energy', 'Ball of Dark Energy', 0.5),
  farm('gift-of-battle', 'Gift of Battle', 0.2),
  farm('badge-of-honor', 'Badge of Honor', 150),
  farm('testimony-of-castoran-heroics', 'Testimony of Castoran Heroics', 25),
  farm('tome-of-knowledge', 'Tome of Knowledge', 5),
  farm('mist-core-fragment', 'Mist Core Fragment', 0.3),
  farm('tales-of-dungeon-delving', 'Tales of Dungeon Delving', 120),
  farm('sun-bead', 'Sun Bead', 500),
  farm('fine-rift-essence', 'Fine Rift Essence', 500),
  farm('masterwork-rift-essence', 'Masterwork Rift Essence', 150),
  farm('rare-rift-essence', 'Rare Rift Essence', 60),
  farm('chromatic-sap', 'Chromatic Sap', 100),
  farm('aether-rich-sap', 'Aether-Rich Sap', 150),
  farm('raw-enchanting-stone', 'Raw Enchanting Stone', 100),
  farm('antiquated-ducat', 'Antiquated Ducat', 150),
  farm('karma', 'Karma', 25_000),
  farm('shadowstone-fragment', 'Shadowstone Fragment', 60),
  farm('research-note', 'Research Note', 2000),
  farm('exotic-essence-of-luck', 'Exotic Essence of Luck', 20),
  farm('grandmaster-mark-shard', 'Grandmaster Mark Shard', 5)
]

/** Ingredients the Siege Turtle collections trade in with Fidget, all on the Trading Post. */
const MOUNT_RESOURCES: readonly EtaResource[] = [
  tradable('kale-leaf', 'Kale Leaf', SIEGE_TURTLE_ITEM.kaleLeaf),
  tradable('carrot', 'Carrot', SIEGE_TURTLE_ITEM.carrot),
  tradable('head-of-lettuce', 'Head of Lettuce', SIEGE_TURTLE_ITEM.headOfLettuce),
  tradable('strawberry', 'Strawberry', SIEGE_TURTLE_ITEM.strawberry),
  tradable('fine-fish-fillet', 'Fine Fish Fillet', SIEGE_TURTLE_ITEM.fineFishFillet),
  tradable('fabulous-fish-fillet', 'Fabulous Fish Fillet', SIEGE_TURTLE_ITEM.fabulousFishFillet),
  tradable('flavorful-fish-fillet', 'Flavorful Fish Fillet', SIEGE_TURTLE_ITEM.flavorfulFishFillet),
  tradable('fantastic-fish-fillet', 'Fantastic Fish Fillet', SIEGE_TURTLE_ITEM.fantasticFishFillet),
  tradable('unidentified-dye', 'Unidentified Dye', SIEGE_TURTLE_ITEM.unidentifiedDye)
]

/** Legendary Insight weekly maximum since the 2026-02-03 raid update (44 encounters + 28 bounties + 6 quickplay). */
export const LEGENDARY_INSIGHTS_PER_WEEK = 78

/** Mystic Forge clover recipe success rate from community drop research (wiki: ~31%). */
export const CLOVER_SUCCESS_RATE = 0.31
/** Per forge attempt: 1 Mystic Coin + 1 Ecto (tradable), 1 Obsidian Shard + 6 Philosopher's Stones (0.6 Spirit Shards). */
export const CLOVER_ATTEMPT_INPUTS = {
  tradables: [ITEM.mysticCoin, ITEM.globOfEctoplasm],
  obsidianShards: 1,
  spiritShards: 0.6
} as const

/** XP cost of each Astral Ward mastery level, up to and including Obsidian Armor Crafting (/v2/masteries). */
export const ASTRAL_WARD_LEVEL_XP: readonly number[] = [508_000, 1_016_000, 1_524_000, 2_159_000, 2_540_000]

/**
 * Every resource the estimator knows. IDs of materials match `MaterialTarget.id` in every goal,
 * which is what lets allocation, history rates and gates share one key.
 * Farm rates are placeholders; observed rates and user overrides replace them.
 */
export const ETA_RESOURCES: readonly EtaResource[] = [
  {
    id: 'legendary-insight',
    label: 'Legendary Insight',
    gate: { kind: 'weeklyCap', perWeek: LEGENDARY_INSIGHTS_PER_WEEK },
    isEstimatedDefault: false
  },
  {
    id: 'provisioner-token',
    label: 'Provisioner Token',
    gate: { kind: 'weeklyCap', perWeek: 50 },
    isEstimatedDefault: true
  },
  { id: 'mystic-clover', label: 'Mystic Clover', gate: { kind: 'forge' }, isEstimatedDefault: false },
  tradable('glob-of-ectoplasm', 'Glob of Ectoplasm', ITEM.globOfEctoplasm),
  tradable('vicious-fang', 'Vicious Fang', ITEM.viciousFang),
  tradable('armored-scale', 'Armored Scale', ITEM.armoredScale),
  tradable('vicious-claw', 'Vicious Claw', ITEM.viciousClaw),
  tradable('ancient-bone', 'Ancient Bone', ITEM.ancientBone),
  tradable('vial-of-powerful-blood', 'Vial of Powerful Blood', ITEM.vialOfPowerfulBlood),
  tradable('powerful-venom-sac', 'Powerful Venom Sac', ITEM.powerfulVenomSac),
  tradable('elaborate-totem', 'Elaborate Totem', ITEM.elaborateTotem),
  tradable('pile-of-crystalline-dust', 'Pile of Crystalline Dust', ITEM.pileOfCrystallineDust),
  farm('obsidian-shard', 'Obsidian Shard', 50),
  farm('spirit-shard', 'Spirit Shard', 10),
  farm('amalgamated-rift-essence', 'Amalgamated Rift Essence', 1),
  farm('ancient-coin', 'Ancient Coin', 100),
  farm('static-charge', 'Static Charge', 150),
  farm('pinch-of-stardust', 'Pinch of Stardust', 150),
  farm('calcified-gasp', 'Calcified Gasp', 150),
  farm('airship-part', 'Airship Part', 200),
  farm('lump-of-aurillium', 'Lump of Aurillium', 200),
  farm('ley-line-crystal', 'Ley Line Crystal', 200),
  farm('auric-ingot', 'Auric Ingot', 3),
  farm('reclaimed-metal-plate', 'Reclaimed Metal Plate', 3),
  farm('chak-egg', 'Chak Egg', 3),
  farm('mastery-xp', 'Astral Ward mastery XP', 300_000),
  farm('collection-item', 'Collection items (non-raid)', 2),
  { id: 'raid-collection', label: 'Envoy Armor I raid drops', gate: { kind: 'weeklyBoss' }, isEstimatedDefault: false },
  ...TRINKET_RESOURCES,
  ...MOUNT_RESOURCES
]

/** Item IDs whose Trading Post price the estimator needs. */
export const ETA_PRICED_ITEM_IDS: readonly number[] = [
  ...new Set([
    ...ETA_RESOURCES.flatMap((resource) => (resource.gate.kind === 'tradable' ? [resource.gate.itemId] : [])),
    ...CLOVER_ATTEMPT_INPUTS.tradables
  ])
]

export const ETA_RESOURCE_IDS: ReadonlySet<string> = new Set(ETA_RESOURCES.map((resource) => resource.id))

export function findEtaResource(id: string): EtaResource | undefined {
  return ETA_RESOURCES.find((resource) => resource.id === id)
}

/** Unit of a user override for this gate, shown next to the input. */
export function rateUnit(gate: Gate): string | null {
  switch (gate.kind) {
    case 'weeklyCap':
      return 'per week'
    case 'farm':
      return 'per hour'
    default:
      return null
  }
}
