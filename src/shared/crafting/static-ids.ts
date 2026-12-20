// ID lists and currency decision prices follow gw2efficiency's MIT-licensed recipe-calculation package
// (github.com/gw2efficiency/recipe-calculation, v3.11.0), so totals line up with their calculator.

import { COIN_CURRENCY_ID } from '@shared/wallet.ts'

/** Tradable items whose recipe includes a daily-limited craft; "Daily cooldowns: Buy" buys these instead. */
export const BUYABLE_DAILY_COOLDOWN_ITEM_IDS: readonly number[] = [
  46738, // Deldrimor Steel Ingot
  80714, // Carbonized Mithrillium Ingot
  46736, // Spiritwood Plank
  80791, // Composite Wood Board
  46739, // Elonian Leather Square
  80723, // Blended Leather Sheet
  46741, // Bolt of Damask
  80775, // Square of Vabbian Silk
  79763, // Gossamer Stuffing
  66913, // Clay Pot
  66993, // Grow Lamp
  66917, // Plate of Meaty Plant Food
  66923, // Plate of Piquant Plant Food
  67377, // Vial of Maize Balm
  67015, // Heat Stone
  91701, // Cultivated Sesame Seed
  91715, // Cultivated Cilantro Leaf
  91793, // Cultivated Mint Leaf
  91796, // Cultivated Clove
  91869 // Cultivated Peppercorn
]

/** Fragment → Shard → Core → Lodestone and Essence promotions; "Mystic Forge Promotions: Disallow" buys these. */
export const MYSTIC_FORGE_PROMOTION_ITEM_IDS: readonly number[] = [
  24304, 24302, 24305, 24303, 24339, 24337, 24340, 24338, 24329, 24327, 24330, 24328, 24324, 24322, 24325, 24323,
  24319, 24317, 24320, 24318, 24314, 24312, 24315, 24313, 24309, 24307, 24310, 24308, 24333, 24332, 24335, 24334
]

/** Mystic Forge outputs whose yield is random; the recipe data stores the average yield. */
export const RANDOM_OUTPUT_YIELDS: Readonly<Record<number, number>> = {
  19675: 0.31 // Mystic Clover
}

/** Copper a unit of each currency is judged to be worth when choosing between a merchant and the TP. */
export const CURRENCY_DECISION_PRICES: Readonly<Record<number, number>> = {
  [COIN_CURRENCY_ID]: 1,
  2: 1, // Karma
  3: 3500, // Laurel
  4: 3000, // Gem
  5: 32, // Ascalonian Tear
  6: 32, // Shard of Zhaitan
  7: 80, // Fractal Relic
  9: 32, // Seal of Beetletun
  10: 32, // Manifesto of the Moletariate
  11: 32, // Deadly Bloom
  12: 32, // Symbol of Koda
  13: 32, // Flame Legion Charr Carving
  14: 32, // Knowledge Crystal
  15: 23, // Badge of Honor
  16: 3600, // Guild Commendation
  19: 70, // Airship Part
  20: 70, // Ley Line Crystal
  22: 70, // Lump of Aurillium
  23: 3600, // Spirit Shard
  24: 1200, // Pristine Fractal Relic
  25: 100, // Geode
  26: 800, // WvW Skirmish Claim Ticket
  27: 45, // Bandit Crest
  28: 3600, // Magnetite Shard
  29: 3600, // Provisioner Token
  31: 50, // Proof of Heroics
  32: 25, // Unbound Magic
  33: 1600, // Ascended Shards of Glory
  34: 9, // Trade Contract
  35: 720, // Elegy Mosaic
  36: 135, // Testimony of Desert Heroics
  39: 3600, // Gaeting Crystal
  45: 50, // Volatile Magic
  50: 25, // Festival Token
  53: 3500, // Green Prophet Shard
  57: 300, // Blue Prophet Shard
  60: 310, // Tyrian Defense Seal
  61: 200, // Research Note
  62: 100, // Unusual Coin
  64: 35, // Jade Sliver
  65: 135, // Testimony of Jade Heroics
  67: 35, // Canach Coins
  68: 320, // Imperial Favor
  69: 32 // Tales of Dungeon Delving
}
