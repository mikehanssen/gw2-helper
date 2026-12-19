import { itemAmount } from '@shared/legendary/check-builders.ts'
import type { SourceTuple } from '@shared/legendary/check-builders.ts'
import { ITEM } from '@shared/legendary/gw2-ids.ts'
import type { MaterialTarget } from '@shared/legendary/tracker-types.ts'
import { TRIBUTE_ITEM } from '@shared/legendary/trinkets/trinket-ids.ts'

/** The eight tier-6 fine materials, each with its Mystic Tribute family gift and the condensed gift that holds it. */
export const T6_FAMILIES = [
  { id: 'vicious-fang', label: 'Vicious Fang', raw: ITEM.viciousFang, gift: TRIBUTE_ITEM.giftOfFangs, condensed: 'might' },
  { id: 'armored-scale', label: 'Armored Scale', raw: ITEM.armoredScale, gift: TRIBUTE_ITEM.giftOfScales, condensed: 'might' },
  { id: 'vicious-claw', label: 'Vicious Claw', raw: ITEM.viciousClaw, gift: TRIBUTE_ITEM.giftOfClaws, condensed: 'might' },
  { id: 'ancient-bone', label: 'Ancient Bone', raw: ITEM.ancientBone, gift: TRIBUTE_ITEM.giftOfBones, condensed: 'might' },
  {
    id: 'vial-of-powerful-blood',
    label: 'Vial of Powerful Blood',
    raw: ITEM.vialOfPowerfulBlood,
    gift: TRIBUTE_ITEM.giftOfBlood,
    condensed: 'magic'
  },
  {
    id: 'powerful-venom-sac',
    label: 'Powerful Venom Sac',
    raw: ITEM.powerfulVenomSac,
    gift: TRIBUTE_ITEM.giftOfVenom,
    condensed: 'magic'
  },
  { id: 'elaborate-totem', label: 'Elaborate Totem', raw: ITEM.elaborateTotem, gift: TRIBUTE_ITEM.giftOfTotems, condensed: 'magic' },
  {
    id: 'pile-of-crystalline-dust',
    label: 'Pile of Crystalline Dust',
    raw: ITEM.pileOfCrystallineDust,
    gift: TRIBUTE_ITEM.giftOfDust,
    condensed: 'magic'
  }
] as const

/** Per-set T6 targets for an armor set; `sources` are the items that already consumed the might or magic T6. */
export function setT6Materials(
  perSet: number,
  sources: Readonly<{ might: readonly SourceTuple[]; magic: readonly SourceTuple[] }>
): MaterialTarget[] {
  return T6_FAMILIES.map((family) => ({
    id: family.id,
    label: family.label,
    group: 'tier6',
    source: 'Trading Post',
    check: itemAmount(perSet, [[family.raw], ...sources[family.condensed]])
  }))
}
